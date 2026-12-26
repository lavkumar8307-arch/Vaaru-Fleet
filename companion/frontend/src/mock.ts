// Demo data for the prototype. Replace with API calls once the backend is connected.
export const vehicles = Array.from({ length: 10 }, (_, i) => {
  const battery = [100, 60, 50, 85, 72, 40, 95, 55, 30, 90][i];
  const status = battery < 40 ? "maintenance" : battery < 60 ? "charging" : "ready";
  return { id: `EV405-${String(i + 1).padStart(2, "0")}`, model: "EV405", battery, status };
});

export const drivers = Array.from({ length: 20 }, (_, i) => ({
  id: `D-${String(i + 1).padStart(2, "0")}`,
  name: `Driver ${i + 1}`,
  level: ["Beginner", "Novice", "Regular", "Pro"][i % 4],
}));
