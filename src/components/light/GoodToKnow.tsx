/** What helps before ordering: a title beside one paragraph (src/styles/agency/brands.css). */
export function GoodToKnow({ title, text }: { title: string; text: string }) {
  return (
    <section className="lnote" aria-labelledby="note-t">
      <h2 id="note-t" className="lsection-title">{title}</h2>
      <p>{text}</p>
    </section>
  );
}
