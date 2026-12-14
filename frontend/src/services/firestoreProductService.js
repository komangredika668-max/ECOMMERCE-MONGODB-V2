
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from "firebase/firestore";

import { db } from "./firebase";

const produkCollection = collection(db, "produk");

// REALTIME READ
export function pantauProduk(callback, onError) {
  return onSnapshot(
    produkCollection,
    (snapshot) => {
      const products = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
        source: "firestore",
      }));

      callback(products);
    },
    (error) => {
      console.error("Firestore Snapshot Error:", error);
      onError?.(error);
    }
  );
}

// CREATE
export async function tambahProduk(data) {
  const docRef = await addDoc(produkCollection, {
    name: data.name,
    price: Number(data.price),
    stock: Number(data.stock),
    source_mysql_id: data.source_mysql_id ?? null,
    source: data.source ?? "firestore",
  });

  return docRef.id;
}

// READ
export async function ambilProduk() {
  const snapshot = await getDocs(produkCollection);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

// UPDATE
export async function ubahProduk(id, data) {
  const produkRef = doc(db, "produk", id);

  await updateDoc(produkRef, {
    name: data.name,
    price: Number(data.price),
    stock: Number(data.stock),
  });
}

// DELETE
export async function hapusProduk(id) {
  const produkRef = doc(db, "produk", id);

  await deleteDoc(produkRef);
}
