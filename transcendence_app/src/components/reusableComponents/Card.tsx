
/*create a basic card with bg color a bold title and a text 
 * exemple in landingPageComponents/BenefitSection.tsx
*/
export function Card({ design }: { design: { color: string; title: string; text: string } }) {
  return (
    <div className={`${design.color} rounded-xl p-6 text-center transition-transform duration-300
              hover:scale-102 hover:shadow`}>
      <h2 className="text-2xl font-bold mb-2">{design.title}</h2>
      <p>{design.text}</p>
    </div>
  );
}

