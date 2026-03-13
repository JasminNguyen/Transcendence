import { Card } from "../reusable-components/Card";
export function BenefitSection() {
  return (
    <section id="features" className="grid md:grid-cols-3 gap-6">
      <Card
        design={{
          color: "bg-pink-200",
          title: "Amazing recipes !",
          text: "Healthy and for every budget !",
        }}
      />
      <Card
        design={{
          color: "bg-green-200",
          title: "Great community !",
          text: "Speak with your cooking friends ! ",
        }}
      />
      <Card
        design={{
          color: "bg-blue-200",
          title: "AI features !",
          text: "Scan your fridge and get a YAMI Meal !",
        }}
      />
    </section>
  );
}
