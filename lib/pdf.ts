import { PDFDocument, StandardFonts, rgb, degrees, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { CompanySetting } from "@prisma/client";

export type DocItem = { designation: string; quantity: number; unitPrice: number; total: number };
export type DocData = {
  kind: "FACTURE" | "PROFORMA" | "DEVIS";
  number: string;
  issueDate: Date;
  validUntil?: Date | null;
  customer: { name: string; phone?: string | null; address?: string | null; email?: string | null };
  vehicle?: { plate: string; label: string; mileage?: number | null } | null;
  items: DocItem[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paid?: number;
  due?: number;
  statusLabel?: string;
  paymentMethods?: string[];
  notes?: string | null;
  terms?: string | null;
  sample?: boolean;
};
export type PdfOptions = { stamp?: boolean; signature?: boolean };

const W = 595.28;
const H = 841.89;
const M = 40;
const navy = rgb(0.04, 0.1, 0.25);
const orange = rgb(0.96, 0.45, 0.1);
const grey = rgb(0.4, 0.45, 0.5);
const light = rgb(0.93, 0.94, 0.96);
const black = rgb(0.1, 0.1, 0.12);

const clean = (s: string) =>
  s.replace(/[\u202f\u00a0]/g, " ").replace(/[^\x20-\x7e\xa0-\xff\u0152\u0153\u2019\u2013\u2014]/g, "?");
const money = (n: number) => clean(new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Math.round(n))) + " FCFA";
const date = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Africa/Dakar" }).format(d);

const TITLES = { FACTURE: "FACTURE", PROFORMA: "FACTURE PRO-FORMA", DEVIS: "DEVIS" } as const;

async function loadImage(pdf: PDFDocument, url?: string | null): Promise<PDFImage | null> {
  try {
    if (!url || !/^https:\/\//.test(url)) return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf[0] === 0x89 && buf[1] === 0x50) return await pdf.embedPng(buf);
    if (buf[0] === 0xff && buf[1] === 0xd8) return await pdf.embedJpg(buf);
    return null;
  } catch {
    return null;
  }
}

function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const out: string[] = [];
  for (const para of clean(text).split(/\r?\n/)) {
    let line = "";
    for (const word of para.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) > maxW && line) {
        out.push(line);
        line = word;
      } else line = test;
    }
    out.push(line);
  }
  return out;
}

export async function buildPdf(doc: DocData, s: CompanySetting, opts: PdfOptions = {}): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await loadImage(pdf, s.logoUrl);
  const stamp = opts.stamp !== false && s.showStamp ? await loadImage(pdf, s.stampUrl) : null;
  const signature = opts.signature !== false && s.showSignature ? await loadImage(pdf, s.signatureUrl) : null;

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;

  const text = (t: string, x: number, yy: number, size = 9, f: PDFFont = font, color = black) =>
    page.drawText(clean(t), { x, y: yy, size, font: f, color });
  const right = (t: string, xr: number, yy: number, size = 9, f: PDFFont = font, color = black) =>
    page.drawText(clean(t), { x: xr - f.widthOfTextAtSize(clean(t), size), y: yy, size, font: f, color });

  const colQty = 350, colPu = 450, colTot = W - M - 6;
  const tableHead = () => {
    page.drawRectangle({ x: M, y: y - 18, width: W - 2 * M, height: 18, color: navy });
    text("Désignation", M + 6, y - 12.5, 8.5, bold, rgb(1, 1, 1));
    right("Qté", colQty, y - 12.5, 8.5, bold, rgb(1, 1, 1));
    right("Prix unitaire", colPu, y - 12.5, 8.5, bold, rgb(1, 1, 1));
    right("Montant", colTot, y - 12.5, 8.5, bold, rgb(1, 1, 1));
    y -= 18;
  };

  const header = () => {
    page.drawRectangle({ x: 0, y: H - 95, width: W, height: 95, color: navy });
    let tx = M;
    if (logo) {
      const h = Math.min(60, (120 * logo.height) / logo.width);
      const w = (h * logo.width) / logo.height;
      page.drawImage(logo, { x: M, y: H - 78, width: w, height: h });
      tx = M + w + 12;
    }
    text(s.companyName, tx, H - 40, 15, bold, rgb(1, 1, 1));
    const lines = [s.address, [s.phone1, s.phone2].filter(Boolean).join(" / "), s.email, s.ninea ? `NINEA : ${s.ninea}` : null].filter(Boolean) as string[];
    lines.forEach((l, i) => text(l, tx, H - 56 - i * 10, 8, font, rgb(0.85, 0.88, 0.95)));
    y = H - 95 - 30;
    text(TITLES[doc.kind], M, y, 20, bold, orange);
    right(`N° ${doc.number}`, W - M, y + 6, 11, bold, navy);
    right(`Date : ${date(doc.issueDate)}`, W - M, y - 8, 9, font, grey);
    if (doc.validUntil && doc.kind !== "FACTURE") right(`Valable jusqu’au : ${date(doc.validUntil)}`, W - M, y - 20, 9, font, grey);
    y -= 38;
  };

  const newPage = (first: boolean) => {
    page = pdf.addPage([W, H]);
    pages.push(page);
    if (first) header();
    else y = H - M - 10;
    if (doc.sample) page.drawText("APERÇU", { x: 120, y: 300, size: 110, font: bold, color: rgb(0.9, 0.9, 0.92), rotate: degrees(40) });
  };

  newPage(true);

  // Client et vehicule
  const boxH = 62;
  const boxW = (W - 2 * M - 12) / 2;
  page.drawRectangle({ x: M, y: y - boxH, width: boxW, height: boxH, color: light });
  text("CLIENT", M + 8, y - 13, 7.5, bold, grey);
  text(doc.customer.name, M + 8, y - 26, 10, bold);
  [doc.customer.phone && `Tél. : ${doc.customer.phone}`, doc.customer.address, doc.customer.email].filter(Boolean).slice(0, 2).forEach((l, i) => text(String(l), M + 8, y - 39 - i * 11, 8.5));
  page.drawRectangle({ x: M + boxW + 12, y: y - boxH, width: boxW, height: boxH, color: light });
  text("VÉHICULE", M + boxW + 20, y - 13, 7.5, bold, grey);
  if (doc.vehicle) {
    text(doc.vehicle.plate, M + boxW + 20, y - 26, 10, bold);
    text(doc.vehicle.label, M + boxW + 20, y - 39, 8.5);
    if (doc.vehicle.mileage) text(`${doc.vehicle.mileage} km`, M + boxW + 20, y - 50, 8.5);
  } else text("Non renseigné", M + boxW + 20, y - 26, 9, font, grey);
  y -= boxH + 20;

  // Lignes
  tableHead();
  for (const it of doc.items) {
    const lines = wrap(it.designation, font, 9, colQty - M - 60);
    const h = lines.length * 11 + 8;
    if (y - h < 70) {
      newPage(false);
      tableHead();
    }
    lines.forEach((l, i) => text(l, M + 6, y - 13 - i * 11, 9));
    right(String(it.quantity), colQty, y - 13, 9);
    right(money(it.unitPrice), colPu, y - 13, 9);
    right(money(it.total), colTot, y - 13, 9);
    y -= h;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.4, color: rgb(0.85, 0.87, 0.9) });
  }

  // Totaux
  if (y < 340) {
    newPage(false);
  }
  y -= 18;
  const row = (label: string, value: string, strong = false, color = black) => {
    text(label, 340, y, strong ? 11 : 9.5, strong ? bold : font, color);
    right(value, colTot, y, strong ? 11 : 9.5, strong ? bold : font, color);
    y -= strong ? 18 : 14;
  };
  const taxed = doc.taxAmount > 0 || doc.taxRate > 0;
  row(taxed ? "Montant HT (avant remise)" : "Sous-total", money(doc.subtotal));
  if (doc.discount > 0) row("Remise", `- ${money(doc.discount)}`);
  if (taxed) {
    row("Montant HT net", money(Math.max(doc.subtotal - doc.discount, 0)));
    row(`Taxe (${doc.taxRate} %)`, money(doc.taxAmount));
  }
  row(doc.kind === "PROFORMA" ? "TOTAL ESTIMÉ" : taxed ? "TOTAL TTC" : "TOTAL", money(doc.total), true, navy);
  if (doc.kind === "FACTURE") {
    row("Montant payé", money(doc.paid ?? 0));
    row("Reste à payer", money(doc.due ?? doc.total), true, (doc.due ?? 0) > 0 ? orange : navy);
    if (doc.statusLabel) row("Statut", doc.statusLabel);
    if (doc.paymentMethods?.length) row("Mode de paiement", doc.paymentMethods.join(", "));
  }

  // Mentions
  y -= 8;
  if (doc.kind === "PROFORMA") {
    const msg = "Facture pro-forma : simple estimation, elle ne constitue ni une facture définitive ni une preuve de paiement.";
    wrap(msg, bold, 8.5, W - 2 * M).forEach((l) => { text(l, M, y, 8.5, bold, orange); y -= 11; });
  }
  const extra = [doc.terms && `Conditions de paiement : ${doc.terms}`, doc.notes && `Observations : ${doc.notes}`].filter(Boolean) as string[];
  for (const e of extra) for (const l of wrap(e, font, 8.5, W - 2 * M).slice(0, 5)) { text(l, M, y, 8.5, font, grey); y -= 11; }

  // Cachet et signature (positions configurables, origine en bas a gauche)
  if (stamp || signature) {
    text("Le responsable", s.signatureX, s.signatureY + 70 + 8, 8, font, grey);
  }
  if (stamp) {
    const w = s.stampWidth;
    page.drawImage(stamp, { x: s.stampX, y: s.stampY, width: w, height: (w * stamp.height) / stamp.width });
  }
  if (signature) {
    const w = s.signatureWidth;
    page.drawImage(signature, { x: s.signatureX, y: s.signatureY, width: w, height: (w * signature.height) / signature.width });
  }

  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: 34 }, end: { x: W - M, y: 34 }, thickness: 0.4, color: rgb(0.8, 0.82, 0.86) });
    const foot = clean(`${s.companyName}${s.ninea ? ` — NINEA ${s.ninea}` : ""} — Page ${i + 1}/${pages.length}`);
    p.drawText(foot, { x: M, y: 22, size: 7, font, color: grey });
  });

  return pdf.save();
}
