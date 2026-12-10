import {
  connectFirestoreEmulator, doc, getFirestore, onSnapshot, runTransaction,
} from "firebase/firestore";
import {initFirebase} from "./firebaseConfig";
import {applyAction, createRoom} from "./matchall";
import type {Action, Player, Room} from "./matchall";

function database() {
  initFirebase();
  const db=getFirestore();
  if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_MATCHALL_EMULATOR === "1") {
    const global=globalThis as typeof globalThis & {__matchallEmulator?: boolean};
    if(!global.__matchallEmulator) {
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
      global.__matchallEmulator=true;
    }
  }
  return db;
}
export function watchRoom(code: string, receive: (room: Room|null)=>void, error: (e:Error)=>void) {
  return onSnapshot(doc(database(),"rooms",code), snap=>{
    const room=snap.data() as Room|undefined;
    receive(room?.version===2?room:null);
  }, error);
}
export async function enterRoom(code:string, player:Player, create:boolean) {
  const db=database();
  const ref=doc(db,"rooms",code);
  await runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    if(!snap.exists()) {
      if(!create) throw new Error("Комната не найдена. Проверь код у ведущего.");
      tx.set(ref,createRoom(player));
      return;
    }
    const room=snap.data() as Room;
    if(room.version!==2) throw new Error("Это комната старой версии. Создай новую.");
    if(create && room.hostId!==player.id) throw new Error("Этот код занят. Создай комнату заново.");
    const next=applyAction(room,{type:"join",player});
    if(next!==room) tx.set(ref,next);
  });
}
export async function actInRoom(code:string, action:Action) {
  const db=database();
  const ref=doc(db,"rooms",code);
  await runTransaction(db,async tx=>{
    const snap=await tx.get(ref);
    const room=snap.data() as Room|undefined;
    if(room?.version!==2) throw new Error("Комната не найдена.");
    const next=applyAction(room,action);
    if(next!==room) tx.set(ref,next);
  });
}
