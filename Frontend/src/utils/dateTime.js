// Central timezone configuration for Vigil
export const APP_TIME_ZONE = "Europe/London";

// Format a date using UK timezone
export const formatUKDate = (date = new Date(), options = {}) => {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    ...options,
  }).format(date);
};

// Get the current UK hour (0–23)
export const getUKHour = (date = new Date()) => {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: APP_TIME_ZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(date)
  );
};

// Generate a greeting based on UK time
export const getUKGreeting = (date = new Date()) => {
  const hour = getUKHour(date);

  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";

  return "Good evening";
};

// Format time in UK timezone (e.g. 08:30 or 08:30:45)
export const formatUKTime = (date = new Date(), includeSeconds = false) => {
  return formatUKDate(date, {
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds && { second: "2-digit" }),
    hourCycle: "h23",
  });
};

// Short UK timezone label (e.g. GMT or BST)
export const getUKZoneLabel = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    timeZoneName: "short",
  }).formatToParts(date);

  return parts.find((part) => part.type === "timeZoneName")?.value || "UK";
};
