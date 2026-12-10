import Link from "next/link";
import Head from "next/head";
import s from "../styles/MatchAll.module.css";
export default function Home() {
  return <main className={s.shell}><Head><title>MatchAll · Игра на совпадения</title></Head>
    <div className={s.brand}>MATCH<span>ALL</span></div>
    <section className={s.card}>
      <div className={s.kicker}>Игра для компании</div>
      <h1>Поймай совпадение.<br/>Или удиви всех.</h1>
      <p>Выберите темы, напишите по три ответа и выясните, насколько похоже вы думаете.</p>
      <Link href="/join" className={s.primary}>Играть</Link>
    </section>
  </main>;
}
