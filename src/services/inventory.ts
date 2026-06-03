import { db } from "@/lib/db";

export async function reserveInventory(items: Array<{ productId: string; quantity: number }>) {
  return db.$transaction(async (tx) => {
    for (const item of items) {
      const inventory = await tx.inventory.findUnique({ where: { productId: item.productId } });
      if (!inventory || inventory.stock - inventory.reserved < item.quantity) {
        throw new Error("One or more items are out of stock.");
      }
      await tx.inventory.update({
        where: { productId: item.productId },
        data: { reserved: { increment: item.quantity } }
      });
    }
  });
}

export async function commitInventory(items: Array<{ productId: string; quantity: number }>, reference: string) {
  return db.$transaction(async (tx) => {
    for (const item of items) {
      const inventory = await tx.inventory.update({
        where: { productId: item.productId },
        data: {
          stock: { decrement: item.quantity },
          reserved: { decrement: item.quantity }
        }
      });
      await tx.stockMovement.create({
        data: {
          inventoryId: inventory.id,
          quantity: -item.quantity,
          reason: "ORDER_PAID",
          reference
        }
      });
    }
  });
}
