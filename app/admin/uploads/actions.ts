"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { put, del } from "@vercel/blob";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireStaff } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { BusinessError } from "@/lib/utils";

const MAX = 4 * 1024 * 1024;
type Kind = "png" | "jpeg" | "webp";

async function sniff(file: File): Promise<Kind | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) return "webp";
  return null;
}

async function checkImage(v: FormDataEntryValue | null, allowed: Kind[]): Promise<{ file: File; kind: Kind }> {
  if (!(v instanceof File) || v.size === 0) throw new BusinessError("Choisissez un fichier.");
  if (v.size > MAX) throw new BusinessError("Fichier trop volumineux (4 Mo maximum).");
  const kind = await sniff(v);
  if (!kind || !allowed.includes(kind)) throw new BusinessError(`Format non accepte (autorises : ${allowed.join(", ").toUpperCase()}).`);
  return { file: v, kind };
}

async function store(path: string, file: File) {
  try {
    return await put(path, file, { access: "public", addRandomSuffix: true, contentType: file.type });
  } catch {
    throw new BusinessError("Stockage indisponible : verifiez BLOB_READ_WRITE_TOKEN.");
  }
}

async function run(path: string, admin: boolean, fn: (userId: string) => Promise<void>) {
  const session = admin ? await requireAdmin() : await requireStaff();
  try {
    await fn(session.user.id);
  } catch (e) {
    if (e instanceof BusinessError) redirect(`${path}?erreur=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath("/admin", "layout");
  redirect(path);
}

const int = (v: FormDataEntryValue | null, min: number, max: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(Math.round(n), min), max) : d;
};

// ---- logo, cachet, signature (administrateur) ----
export async function uploadCompanyAsset(fd: FormData) {
  const path = "/admin/parametres/documents";
  await run(path, true, async (userId) => {
    const kind = String(fd.get("kind"));
    if (!["logo", "stamp", "signature"].includes(kind)) throw new BusinessError("Type inconnu.");
    // pdf-lib ne gere que PNG et JPEG
    const { file, kind: ext } = await checkImage(fd.get("file"), kind === "logo" ? ["png", "jpeg"] : ["png"]);
    const blob = await store(`company/${kind}.${ext === "jpeg" ? "jpg" : ext}`, file);
    const data: Prisma.CompanySettingUpdateInput = kind === "logo" ? { logoUrl: blob.url } : kind === "stamp" ? { stampUrl: blob.url } : { signatureUrl: blob.url };
    await prisma.companySetting.upsert({ where: { id: "settings" }, update: data, create: { id: "settings", ...(data as Prisma.CompanySettingCreateInput) } });
    await prisma.companyDocument.create({ data: { name: file.name, type: kind, url: blob.url } });
    await prisma.$transaction((tx) => logAudit(tx, { userId, action: "UPLOAD", entity: "CompanySetting", entityId: "settings", details: kind }));
  });
}

export async function saveDocumentLayout(fd: FormData) {
  await run("/admin/parametres/documents", true, async (userId) => {
    const data = {
      showStamp: fd.get("showStamp") === "on", showSignature: fd.get("showSignature") === "on",
      stampX: int(fd.get("stampX"), 0, 560, 330), stampY: int(fd.get("stampY"), 40, 780, 110), stampWidth: int(fd.get("stampWidth"), 30, 300, 120),
      signatureX: int(fd.get("signatureX"), 0, 560, 455), signatureY: int(fd.get("signatureY"), 40, 780, 110), signatureWidth: int(fd.get("signatureWidth"), 30, 300, 100),
    };
    await prisma.companySetting.upsert({ where: { id: "settings" }, update: data, create: { id: "settings", ...data } });
    await prisma.$transaction((tx) => logAudit(tx, { userId, action: "UPDATE", entity: "CompanySetting", entityId: "settings", details: "mise en page documents" }));
  });
}

// ---- images produits (personnel) ----
export async function uploadProductImage(fd: FormData) {
  const id = String(fd.get("productId"));
  await run(`/admin/produits/${id}/images`, false, async (userId) => {
    const { file, kind } = await checkImage(fd.get("file"), ["png", "jpeg", "webp"]);
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new BusinessError("Produit introuvable.");
    const blob = await store(`products/${product.reference}.${kind === "jpeg" ? "jpg" : kind}`, file);
    const first = (await prisma.productImage.count({ where: { productId: id } })) === 0;
    await prisma.productImage.create({ data: { productId: id, url: blob.url, isMain: first } });
    await prisma.$transaction((tx) => logAudit(tx, { userId, action: "UPLOAD", entity: "Product", entityId: id }));
  });
}

export async function setMainImage(fd: FormData) {
  const id = String(fd.get("productId"));
  await run(`/admin/produits/${id}/images`, false, async () => {
    await prisma.$transaction([
      prisma.productImage.updateMany({ where: { productId: id }, data: { isMain: false } }),
      prisma.productImage.update({ where: { id: String(fd.get("imageId")) }, data: { isMain: true } }),
    ]);
  });
}

export async function deleteProductImage(fd: FormData) {
  const id = String(fd.get("productId"));
  await run(`/admin/produits/${id}/images`, false, async (userId) => {
    const img = await prisma.productImage.findUnique({ where: { id: String(fd.get("imageId")) } });
    if (!img || img.productId !== id) throw new BusinessError("Image introuvable.");
    await prisma.productImage.delete({ where: { id: img.id } });
    if (img.isMain) {
      const next = await prisma.productImage.findFirst({ where: { productId: id } });
      if (next) await prisma.productImage.update({ where: { id: next.id }, data: { isMain: true } });
    }
    if (img.url.includes("blob.vercel-storage.com")) await del(img.url).catch(() => undefined);
    await prisma.$transaction((tx) => logAudit(tx, { userId, action: "DELETE_IMAGE", entity: "Product", entityId: id }));
  });
}
