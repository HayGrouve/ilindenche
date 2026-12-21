/** Greeting for the local hour (0–23) of the editor's computer. */
export function greetingFor(hour: number): string {
  if (hour >= 4 && hour < 11) return "Добро утро";
  if (hour >= 11 && hour < 18) return "Добър ден";
  return "Добър вечер";
}
