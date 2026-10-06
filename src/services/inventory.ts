import type { Prisma } from "@prisma/client";
import { mergeCartLines, type CartLine } from "@/lib/payments/verification";

/**
 * All inventory mutations take a transaction client so they commit or roll back
 * together with the order/payment changes that caused them.
 */
type Tx = Prisma.TransactionClient;

export class OutOfStockError extends Error {
  constructor(message = "One or more items are out of stock.") {
    super(message);
    this.name = "OutOfStockError";
  }
}

export async function reserveInventory(tx: Tx, items: CartLine[]) {
  for (const item of mergeCartLines(items)) {
    const inventory = await tx.inventory.findUnique({ where: { productId: item.productId } });
    if (!inventory || inventory.stock - inventory.reserved < item.quantity) throw new OutOfStockError();

    // Conditional update guards against two concurrent checkouts grabbing the same last unit.
    const updated = await tx.inventory.updateMany({
      where: { productId: item.productId, reserved: inventory.reserved },
      data: { reserved: { increment: item.quantity } }
    });
    if (updated.count !== 1) throw new OutOfStockError("Stock changed while you were checking out. Please try again.");
  }
}

export async function commitInventory(tx: Tx, items: CartLine[], reference: string) {
  for (const item of mergeCartLines(items)) {
    const inventory = await tx.inventory.update({
      where: { productId: item.productId },
      data: { stock: { decrement: item.quantity }, reserved: { decrement: item.quantity } }
    });
    await tx.stockMovement.create({
      data: { inventoryId: inventory.id, quantity: -item.quantity, reason: "ORDER_PAID", reference }
    });
  }
}

export async function releaseInventory(tx: Tx, items: CartLine[], reference: string) {
  for (const item of mergeCartLines(items)) {
    const inventory = await tx.inventory.findUnique({ where: { productId: item.productId } });
    if (!inventory) continue;
    const release = Math.min(item.quantity, inventory.reserved);
    if (release <= 0) continue;
    await tx.inventory.update({ where: { id: inventory.id }, data: { reserved: { decrement: release } } });
    await tx.stockMovement.create({
      data: { inventoryId: inventory.id, quantity: 0, reason: `RESERVATION_RELEASED:${release}`, reference }
    });
  }
}
