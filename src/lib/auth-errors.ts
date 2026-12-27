/** Mappar vanliga Supabase-felmeddelanden till vänlig svensk text. */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Fel e-post eller lösenord.";
  if (m.includes("email not confirmed")) {
    return "Din e-post är inte bekräftad än. Öppna bekräftelsemejlet (kolla skräpposten) eller skicka ett nytt nedan.";
  }
  if (m.includes("user already registered")) {
    return "Det finns redan ett konto med denna e-post. Logga in i stället.";
  }
  if (m.includes("password should be at least")) {
    return "Lösenordet måste vara minst 8 tecken.";
  }
  if (m.includes("should be different from the old password")) {
    return "Välj ett lösenord som skiljer sig från det gamla.";
  }
  if (m.includes("weak") && m.includes("password")) {
    return "Lösenordet är för lätt att gissa. Välj ett annat.";
  }
  if (m.includes("auth session missing")) {
    return "Länken har gått ut. Begär en ny under Logga in → Glömt lösenord?";
  }
  if (m.includes("email address") && m.includes("invalid")) {
    return "Den e-postadressen ser inte ut att finnas. Kontrollera stavningen.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "För många mejl eller försök just nu. Vänta en liten stund och försök igen.";
  }
  return message;
}

/** Sant när felet betyder "kontot finns men e-posten är inte bekräftad". */
export function isUnconfirmed(message: string): boolean {
  return message.toLowerCase().includes("email not confirmed");
}
