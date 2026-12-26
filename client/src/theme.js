import sun from "./wallpapers/sun.svg?raw";
import mon from "./wallpapers/mon.svg?raw";
import tue from "./wallpapers/tue.svg?raw";
import wed from "./wallpapers/wed.svg?raw";
import thu from "./wallpapers/thu.svg?raw";
import fri from "./wallpapers/fri.svg?raw";
import sat from "./wallpapers/sat.svg?raw";

// One timezone for everyone, so all devices show the same wallpaper on the same day.
export const TIMEZONE = "Asia/Kolkata";
const THEMES = {
  Sun: ["Chest CT", sun], Mon: ["Cardiac MRI", mon], Tue: ["ECG", tue], Wed: ["Molecular biology", wed],
  Thu: ["Brain MRI", thu], Fri: ["Immunotherapy", fri], Sat: ["Cerebral angiography", sat],
};

// A real image named after the day (for example sat.jpg) replaces that day's drawing.
const photos = import.meta.glob("./wallpapers/*.{jpg,jpeg,png,webp}", { eager: true, query: "?url", import: "default" });

export function themeFor(date) {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, weekday: "short" }).format(date);
  const [name, svg] = THEMES[day];
  const photo = Object.entries(photos).find(([path]) => path.includes(`/${day.toLowerCase()}.`));
  return { name, url: photo ? photo[1] : `data:image/svg+xml,${encodeURIComponent(svg)}` };
}
