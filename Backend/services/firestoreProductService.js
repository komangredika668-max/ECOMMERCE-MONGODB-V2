
const { firestore } = require("../config/firebase");

const produkCollection = firestore.collection("produk");

// Mengambil produk berdasarkan ID Firestore
async function getFirestoreProduct(productId) {
  const doc = await produkCollection.doc(productId).get();

  if (!doc.exists) {
    return null;
  }

  return {
    id: doc.id,
    ...doc.data(),
  };
}

// Mengurangi stok beberapa produk dalam satu transaksi Firestore
async function reduceFirestoreStock(items) {
  if (!items.length) return;

  const quantities = new Map();

  for (const item of items) {
    const id = item.firestoreProductId;
    quantities.set(id, (quantities.get(id) || 0) + item.qty);
  }

  await firestore.runTransaction(async (transaction) => {
    const products = [];

    // Baca seluruh dokumen sebelum melakukan penulisan
    for (const [id, qty] of quantities) {
      const ref = produkCollection.doc(id);
      const snapshot = await transaction.get(ref);

      if (!snapshot.exists) {
        throw new Error(`Produk Firestore ${id} tidak ditemukan`);
      }

      const stock = Number(snapshot.data().stock);

      if (
        !Number.isSafeInteger(stock) ||
        stock < qty
      ) {
        throw new Error("Stok produk Firestore tidak mencukupi");
      }

      products.push({
        ref,
        stock,
        qty,
      });
    }

    for (const product of products) {
      transaction.update(product.ref, {
        stock: product.stock - product.qty,
      });
    }
  });
}

// Mengembalikan stok produk Firestore

async function restoreFirestoreStock(items, operationId) {
  if (!items.length) return;

  if (
    typeof operationId !== "string" ||
    !operationId.trim()
  ) {
    throw new Error("ID pengembalian stok wajib diisi");
  }

  const quantities = new Map();

  for (const item of items) {
    const id = item.firestoreProductId;

    if (
      typeof id !== "string" ||
      !Number.isSafeInteger(item.qty) ||
      item.qty < 1
    ) {
      throw new Error("Data pengembalian stok tidak valid");
    }

    quantities.set(
      id,
      (quantities.get(id) || 0) + item.qty
    );
  }

  const restorationRef = firestore
    .collection("stock_restorations")
    .doc(operationId);

  await firestore.runTransaction(async (transaction) => {
    // Periksa apakah pengembalian pernah dilakukan
    const restoration = await transaction.get(restorationRef);

    if (restoration.exists) {
      return;
    }

    const products = [];

    // Baca semua produk terlebih dahulu
    for (const [id, qty] of quantities) {
      const ref = produkCollection.doc(id);
      const snapshot = await transaction.get(ref);

      if (!snapshot.exists) {
        throw new Error(`Produk Firestore ${id} tidak ditemukan`);
      }

      const stock = Number(snapshot.data().stock);

      if (!Number.isSafeInteger(stock) || stock < 0) {
        throw new Error("Stok produk Firestore tidak valid");
      }

      products.push({
        ref,
        stock,
        qty,
      });
    }

    // Setelah semua pembacaan selesai, lakukan penulisan
    for (const product of products) {
      transaction.update(product.ref, {
        stock: product.stock + product.qty,
      });
    }

    // Catat operasi agar tidak dilakukan dua kali
    transaction.create(restorationRef, {
      operationId,
      createdAt: new Date(),
    });
  });
}


module.exports = {
  getFirestoreProduct,
  reduceFirestoreStock,
  restoreFirestoreStock,
};
