-- Optionnel (apres le premier deploiement) : garde-fous de coherence du stock et des factures.
-- A executer dans la console SQL de Neon.
ALTER TABLE "products" ADD CONSTRAINT "products_stock_non_negatif" CHECK ("stock" >= 0);
ALTER TABLE "products" ADD CONSTRAINT "products_reserved_non_negatif" CHECK ("reserved" >= 0);
ALTER TABLE "products" ADD CONSTRAINT "products_reserved_lte_stock" CHECK ("reserved" <= "stock");
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_paid_valide" CHECK ("paidAmount" >= 0 AND "paidAmount" <= "totalAmount");
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_qty_positive" CHECK ("quantity" > 0);
