"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { InterventionStatus, OrderStatus, PaymentMethod, QuoteStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireStaff } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { nextNumber } from "@/lib/numbering";
import { BusinessError, slugify } from "@/lib/utils";
import { stockAdjust, stockEntry } from "@/services/stock";
import { updateOrderStatus, validateOrderPayment } from "@/services/orders";
import { addInterventionPart, createIntervention, removeInterventionPart, updateIntervention } from "@/services/interventions";
import { convertQuoteToIntervention, createQuote, setQuoteStatus, type QuoteLineInput } from "@/services/quotes";
import { createInvoiceFromIntervention, createInvoiceFromQuote, recordInvoicePayment } from "@/services/invoices";
import { createPurchase, receivePurchase } from "@/services/purchases";

type Staff = { id: string };

/** Execute une action metier ; les erreurs metier reviennent sur la page avec un message. */
async function run(path: string, fn: (u: Staff) => Promise<string | void>, admin = false) {
  const session = admin ? await requireAdmin() : await requireStaff();
  let next: string | void;
  try {
    next = await fn({ id: session.user.id });
  } catch (e) {
    if (e instanceof BusinessError) redirect(`${path}?erreur=${encodeURIComponent(e.message)}`);
    if (e instanceof z.ZodError) redirect(`${path}?erreur=${encodeURIComponent("Donnees invalides : verifiez le formulaire.")}`);
    if (typeof e === "object" && e && "code" in e && (e as { code: string }).code === "P2002") redirect(`${path}?erreur=${encodeURIComponent("Cette valeur existe deja (doublon).")}`);
    throw e;
  }
  revalidatePath("/admin", "layout");
  if (next) redirect(next);
}

const num = (v: FormDataEntryValue | null, d = 0) => (v === null || v === "" ? d : Number(v));
const str = (v: FormDataEntryValue | null) => (v === null || String(v).trim() === "" ? undefined : String(v).trim());

// ---------- produits ----------
export async function createProduct(fd: FormData) {
  await run("/admin/produits/nouveau", async (u) => {
    const d = z.object({
      reference: z.string().min(1), name: z.string().min(2), category: z.string().min(2), brand: z.string().optional(),
      purchasePrice: z.coerce.number().min(0), salePrice: z.coerce.number().min(0), stock: z.coerce.number().int().min(0),
      minStock: z.coerce.number().int().min(0), description: z.string().optional(), imageUrl: z.string().url().optional().or(z.literal("")),
    }).parse(Object.fromEntries(fd));
    const category = await prisma.productCategory.upsert({ where: { name: d.category }, update: {}, create: { name: d.category, slug: slugify(d.category) } });
    const brand = d.brand ? await prisma.brand.upsert({ where: { name: d.brand }, update: {}, create: { name: d.brand, slug: slugify(d.brand) } }) : null;
    await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          reference: d.reference.trim(), name: d.name, slug: `${slugify(d.name)}-${slugify(d.reference)}`, description: d.description,
          categoryId: category.id, brandId: brand?.id, purchasePrice: d.purchasePrice, salePrice: d.salePrice, stock: d.stock, minStock: d.minStock,
          images: d.imageUrl ? { create: [{ url: d.imageUrl, isMain: true }] } : undefined,
        },
      });
      if (d.stock > 0) await tx.stockMovement.create({ data: { productId: p.id, type: "ENTREE", quantity: d.stock, note: "Stock initial", userId: u.id } });
      await logAudit(tx, { userId: u.id, action: "CREATE", entity: "Product", entityId: p.id, details: p.reference });
    });
    return "/admin/produits";
  });
}

export async function updateProduct(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/produits/${id}`, async (u) => {
    const promo = str(fd.get("promotionRate"));
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name: String(fd.get("name")), description: str(fd.get("description")), purchasePrice: num(fd.get("purchasePrice")), salePrice: num(fd.get("salePrice")),
          minStock: num(fd.get("minStock")), promotionRate: promo ? Math.min(Math.max(Number(promo), 0), 90) : null,
          isFeatured: fd.get("isFeatured") === "on", isNew: fd.get("isNew") === "on", status: fd.get("status") === "INACTIF" ? "INACTIF" : "ACTIF",
        },
      });
      await logAudit(tx, { userId: u.id, action: "UPDATE", entity: "Product", entityId: id });
    });
    return `/admin/produits/${id}`;
  });
}

export async function addProductImage(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/produits/${id}`, async (u) => {
    const url = z.string().url().parse(fd.get("url"));
    const main = (await prisma.productImage.count({ where: { productId: id } })) === 0;
    await prisma.productImage.create({ data: { productId: id, url, isMain: main } });
    await prisma.$transaction((tx) => logAudit(tx, { userId: u.id, action: "ADD_IMAGE", entity: "Product", entityId: id }));
  });
}

export async function addCompatibility(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/produits/${id}`, async () => {
    const make = z.string().min(2).parse(fd.get("make"));
    await prisma.productCompatibility.create({
      data: { productId: id, make, model: str(fd.get("model")), yearFrom: fd.get("yearFrom") ? num(fd.get("yearFrom")) : null, yearTo: fd.get("yearTo") ? num(fd.get("yearTo")) : null },
    });
  });
}

// ---------- stock ----------
export async function stockEntryAction(fd: FormData) {
  await run("/admin/stocks", async (u) => { await stockEntry(String(fd.get("productId")), num(fd.get("quantity")), str(fd.get("note")), u.id); });
}
export async function stockAdjustAction(fd: FormData) {
  await run("/admin/stocks", async (u) => { await stockAdjust(String(fd.get("productId")), num(fd.get("quantity"), -1), str(fd.get("note")), u.id); });
}

// ---------- clients / vehicules ----------
export async function createCustomer(fd: FormData) {
  await run("/admin/clients/nouveau", async (u) => {
    const d = z.object({ firstName: z.string().min(1), lastName: z.string().min(1), phone: z.string().min(9), type: z.enum(["PARTICULIER", "PROFESSIONNEL"]) }).parse(Object.fromEntries(fd));
    const c = await prisma.customer.create({ data: { ...d, whatsapp: str(fd.get("whatsapp")), email: str(fd.get("email")), address: str(fd.get("address")) } });
    await prisma.$transaction((tx) => logAudit(tx, { userId: u.id, action: "CREATE", entity: "Customer", entityId: c.id }));
    return `/admin/clients/${c.id}`;
  });
}

export async function createVehicle(fd: FormData) {
  await run("/admin/vehicules", async (u) => {
    const d = z.object({ customerId: z.string().min(1), plateNumber: z.string().min(3), brand: z.string().min(1), model: z.string().min(1) }).parse(Object.fromEntries(fd));
    const v = await prisma.vehicle.create({
      data: { ...d, plateNumber: d.plateNumber.toUpperCase().trim(), year: fd.get("year") ? num(fd.get("year")) : null, fuelType: str(fd.get("fuelType")), engine: str(fd.get("engine")), mileage: fd.get("mileage") ? num(fd.get("mileage")) : null, chassisNumber: str(fd.get("chassisNumber")) },
    });
    await prisma.$transaction((tx) => logAudit(tx, { userId: u.id, action: "CREATE", entity: "Vehicle", entityId: v.id, details: v.plateNumber }));
    return "/admin/vehicules";
  });
}

// ---------- reparations ----------
export async function createInterventionAction(fd: FormData) {
  await run("/admin/reparations", async (u) => {
    const v = await prisma.vehicle.findUnique({ where: { id: String(fd.get("vehicleId")) } });
    if (!v) throw new BusinessError("Vehicule introuvable.");
    const i = await createIntervention(
      { customerId: v.customerId, vehicleId: v.id, serviceId: str(fd.get("serviceId")), problem: z.string().min(3).parse(fd.get("problem")), mileage: fd.get("mileage") ? num(fd.get("mileage")) : undefined, mechanicName: str(fd.get("mechanicName")) },
      u.id
    );
    return `/admin/reparations/${i.id}`;
  });
}
export async function updateInterventionAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/reparations/${id}`, async (u) => {
    await updateIntervention(id, {
      diagnosis: str(fd.get("diagnosis")), workToDo: str(fd.get("workToDo")), laborCost: num(fd.get("laborCost")),
      status: String(fd.get("status")) as InterventionStatus, mechanicName: str(fd.get("mechanicName")),
      expectedDelivery: fd.get("expectedDelivery") ? new Date(String(fd.get("expectedDelivery"))) : null,
    }, u.id);
  });
}
export async function addPartAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/reparations/${id}`, async (u) => {
    const ref = String(fd.get("reference")).trim();
    const p = await prisma.product.findUnique({ where: { reference: ref } });
    if (!p) throw new BusinessError("Reference de piece inconnue.");
    await addInterventionPart(id, p.id, num(fd.get("quantity")), u.id);
  });
}
export async function removePartAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/reparations/${id}`, async (u) => { await removeInterventionPart(String(fd.get("partId")), u.id); });
}
export async function invoiceFromInterventionAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/reparations/${id}`, async (u) => { const inv = await createInvoiceFromIntervention(id, u.id); return `/admin/facturation/${inv.id}`; });
}

// ---------- depannage ----------
export async function createBreakdownAdmin(fd: FormData) {
  await run("/admin/depannage", async (u) => {
    const d = z.object({ customerId: z.string().min(1), vehicleType: z.string().min(2), location: z.string().min(3), problem: z.string().min(3) }).parse(Object.fromEntries(fd));
    await prisma.$transaction(async (tx) => {
      const b = await tx.breakdown.create({ data: { ...d, reference: await nextNumber(tx, "DEP"), plateNumber: str(fd.get("plateNumber"))?.toUpperCase(), assignedTo: str(fd.get("assignedTo")) } });
      await logAudit(tx, { userId: u.id, action: "CREATE", entity: "Breakdown", entityId: b.id });
    });
  });
}
export async function updateBreakdown(fd: FormData) {
  await run("/admin/depannage", async (u) => {
    const travel = num(fd.get("travelFee"));
    const cost = num(fd.get("serviceCost"));
    const id = String(fd.get("id"));
    await prisma.$transaction(async (tx) => {
      await tx.breakdown.update({ where: { id }, data: { status: String(fd.get("status")) as "APPEL_RECU" | "EN_COURS" | "TERMINE" | "ANNULE", assignedTo: str(fd.get("assignedTo")), travelFee: travel, serviceCost: cost, totalAmount: travel + cost } });
      await logAudit(tx, { userId: u.id, action: "UPDATE", entity: "Breakdown", entityId: id, details: String(fd.get("status")) });
    });
  });
}

// ---------- devis / pro-forma ----------
export async function createQuoteAction(fd: FormData) {
  await run("/admin/devis/nouveau", async (u) => {
    const lines: QuoteLineInput[] = [];
    for (let i = 0; i < 6; i++) {
      const designation = str(fd.get(`designation${i}`));
      const ref = str(fd.get(`ref${i}`));
      if (!designation && !ref) continue;
      const product = ref ? await prisma.product.findUnique({ where: { reference: ref } }) : null;
      if (ref && !product) throw new BusinessError(`Reference inconnue : ${ref}`);
      const price = fd.get(`price${i}`) ? num(fd.get(`price${i}`)) : product ? Math.round(Number(product.salePrice)) : 0;
      lines.push({ designation: designation ?? product!.name, quantity: Math.max(1, num(fd.get(`qty${i}`), 1)), unitPrice: price, productId: product?.id });
    }
    const q = await createQuote(
      { type: String(fd.get("type")) === "PROFORMA" ? "PROFORMA" : "DEVIS", customerId: String(fd.get("customerId")), vehicleId: str(fd.get("vehicleId")), discount: num(fd.get("discount")), notes: str(fd.get("notes")), paymentTerms: str(fd.get("paymentTerms")), validDays: num(fd.get("validDays"), 15), lines },
      u.id
    );
    return `/admin/devis/${q.id}`;
  });
}
export async function quoteStatusAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/devis/${id}`, async (u) => { await setQuoteStatus(id, String(fd.get("status")) as QuoteStatus, u.id); });
}
export async function convertQuoteAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/devis/${id}`, async (u) => { const i = await convertQuoteToIntervention(id, u.id); return `/admin/reparations/${i.id}`; });
}
export async function invoiceFromQuoteAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/devis/${id}`, async (u) => { const inv = await createInvoiceFromQuote(id, u.id); return `/admin/facturation/${inv.id}`; });
}

// ---------- paiements ----------
export async function invoicePaymentAction(fd: FormData) {
  const id = String(fd.get("id"));
  await run(`/admin/facturation/${id}`, async (u) => {
    await recordInvoicePayment({ invoiceId: id, amount: num(fd.get("amount")), method: String(fd.get("method")) as PaymentMethod, transactionId: str(fd.get("transactionId")) }, u.id);
  });
}
export async function validatePaymentAction(fd: FormData) {
  await run("/admin/encaissements", async (u) => { await validateOrderPayment(String(fd.get("paymentId")), u.id); });
}
export async function orderStatusAction(fd: FormData) {
  await run("/admin/commandes", async (u) => { await updateOrderStatus(String(fd.get("orderId")), String(fd.get("status")) as OrderStatus, u.id); });
}

// ---------- fournisseurs / achats ----------
export async function createSupplier(fd: FormData) {
  await run("/admin/fournisseurs", async (u) => {
    const name = z.string().min(2).parse(fd.get("name"));
    const s = await prisma.supplier.create({ data: { name, phone: str(fd.get("phone")), email: str(fd.get("email")), address: str(fd.get("address")), products: str(fd.get("products")) } });
    await prisma.$transaction((tx) => logAudit(tx, { userId: u.id, action: "CREATE", entity: "Supplier", entityId: s.id }));
  });
}
export async function createPurchaseAction(fd: FormData) {
  await run("/admin/fournisseurs", async (u) => {
    const p = await prisma.product.findUnique({ where: { reference: String(fd.get("reference")).trim() } });
    if (!p) throw new BusinessError("Reference de produit inconnue.");
    await createPurchase({ supplierId: String(fd.get("supplierId")), productId: p.id, quantity: num(fd.get("quantity")), unitPrice: num(fd.get("unitPrice")), notes: str(fd.get("notes")) }, u.id);
  });
}
export async function receivePurchaseAction(fd: FormData) {
  await run("/admin/fournisseurs", async (u) => { await receivePurchase(String(fd.get("id")), u.id); });
}

// ---------- administration ----------
export async function saveSettings(fd: FormData) {
  await run("/admin/parametres", async (u) => {
    const data = {
      companyName: String(fd.get("companyName")), responsibleName: str(fd.get("responsibleName")), address: str(fd.get("address")),
      phone1: str(fd.get("phone1")), phone2: str(fd.get("phone2")), whatsapp: str(fd.get("whatsapp")), email: str(fd.get("email")), ninea: str(fd.get("ninea")),
      taxRate: Math.min(Math.max(num(fd.get("taxRate")), 0), 100), deliveryFee: Math.max(num(fd.get("deliveryFee")), 0), deliveryZones: str(fd.get("deliveryZones")),
      logoUrl: str(fd.get("logoUrl")), stampUrl: str(fd.get("stampUrl")), signatureUrl: str(fd.get("signatureUrl")),
      showStamp: fd.get("showStamp") === "on", showSignature: fd.get("showSignature") === "on",
    };
    await prisma.$transaction(async (tx) => {
      await tx.companySetting.upsert({ where: { id: "settings" }, update: data, create: { id: "settings", ...data } });
      await logAudit(tx, { userId: u.id, action: "UPDATE", entity: "CompanySetting", entityId: "settings" });
    });
  }, true);
}

export async function createStaffUser(fd: FormData) {
  await run("/admin/utilisateurs", async (u) => {
    const d = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(10), role: z.enum(["ADMINISTRATEUR", "GESTIONNAIRE"]) }).parse(Object.fromEntries(fd));
    const role = await prisma.role.findUniqueOrThrow({ where: { name: d.role } });
    const user = await prisma.user.create({ data: { name: d.name, email: d.email.toLowerCase(), passwordHash: await bcrypt.hash(d.password, 12), roleId: role.id } });
    await prisma.$transaction((tx) => logAudit(tx, { userId: u.id, action: "CREATE", entity: "User", entityId: user.id, details: d.role }));
  }, true);
}
export async function toggleUser(fd: FormData) {
  await run("/admin/utilisateurs", async (u) => {
    const id = String(fd.get("id"));
    if (id === u.id) throw new BusinessError("Vous ne pouvez pas desactiver votre propre compte.");
    const user = await prisma.user.findUniqueOrThrow({ where: { id } });
    await prisma.user.update({ where: { id }, data: { isActive: !user.isActive } });
    await prisma.$transaction((tx) => logAudit(tx, { userId: u.id, action: user.isActive ? "DEACTIVATE" : "ACTIVATE", entity: "User", entityId: id }));
  }, true);
}
