import sun from "./wallpapers/sun.webp";
import mon from "./wallpapers/mon.webp";
import tue from "./wallpapers/tue.webp";
import wed from "./wallpapers/wed.webp";
import thu from "./wallpapers/thu.webp";
import fri from "./wallpapers/fri.webp";
import sat from "./wallpapers/sat.webp";

// One timezone for everyone, so all devices show the same wallpaper on the same day.
export const TIMEZONE = "Asia/Kolkata";
const THEMES = {
  Sun: ["Chest CT", sun], Mon: ["Cardiac MRI", mon], Tue: ["ECG", tue], Wed: ["Molecular biology", wed],
  Thu: ["Brain MRI", thu], Fri: ["Immunotherapy", fri], Sat: ["Cerebral angiography", sat],
};

export function themeFor(date) {
  const [name, url] = THEMES[new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, weekday: "short" }).format(date)];
  return { name, url };
}
