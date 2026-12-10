import {useState} from "react";
import {useRouter} from "next/router";
import {v4 as uuid} from "uuid";
import {enterRoom} from "../lib/matchallStore";
import s from "../styles/MatchAll.module.css";
export default function Join() {
  const router=useRouter();
  const [name,setName]=useState("");
  const [code,setCode]=useState("");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const fromLink=typeof router.query.code==="string"?router.query.code.toUpperCase():"";
  async function enter(create:boolean) {
    const roomCode=create?uuid().slice(0,6).toUpperCase():(code||fromLink).trim().toUpperCase();
    if(!name.trim()||!/^[A-Z0-9]{6}$/.test(roomCode)) return;
    setPending(true);setError("");
    try {
      const storage="matchall:"+roomCode;
      const player={id:sessionStorage.getItem(storage)||uuid(),name:name.trim()};
      await enterRoom(roomCode,player,create);
      sessionStorage.setItem(storage,player.id);
      await router.push("/room/"+roomCode);
    } catch(e) {setError(e instanceof Error?e.message:"Не удалось открыть комнату.");}
    finally {setPending(false);}
  }
  return <main className={s.shell}>
    <div className={s.brand}>MATCH<span>ALL</span></div>
    <section className={s.card}>
      <div className={s.kicker}>Вход в игру</div><h1>Как тебя зовут?</h1>
      <form className={s.stack} onSubmit={e=>{e.preventDefault();void enter(false);}}>
        <label>Имя<input required maxLength={24} value={name} onChange={e=>setName(e.target.value)} placeholder="Твоё имя"/></label>
        <label>Код комнаты<input maxLength={6} value={code||fromLink} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Например, A42B1C" autoCapitalize="characters"/></label>
        <button className={s.primary} type="submit" disabled={pending||!name.trim()||(code||fromLink).trim().length!==6}>Войти в комнату</button>
        {!fromLink&&<button className={s.secondary} type="button" disabled={pending||!name.trim()} onClick={()=>void enter(true)}>Создать новую комнату</button>}
        {error&&<p role="alert" className={s.error}>{error}</p>}
      </form>
    </section>
  </main>;
}
