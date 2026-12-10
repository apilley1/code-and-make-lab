// School editions. The same site can show a school's own name, booklet page
// references and wording, chosen by the web address it is opened at, for
// example myschool.codeandmakelab.com. On codeandmakelab.com (and any other
// address) nothing changes: the site stays generic.
//
// To try an edition on a preview address (*.pages.dev or this computer), add
// ?school=myschool (the edition's id) to the address once; ?school=none goes back to the generic
// site. That switch is ignored on the real domains.
//
// A plain script (not a module) also reads this rule early, to send the
// home page to the school's own home page: see the top of index.html.

export const SCHOOLS = {
  // Add a school edition here, for example:
  // myschool: { id: "myschool", siteName: "…", schoolName: "…", tagline: "…", home: "myschool/" },
};

const PREF_KEY = "cml:school-preview";

function isPreviewHost(host) {
  return host.endsWith(".pages.dev") || host === "localhost" || host === "127.0.0.1" || host === "";
}

export function schoolIdFor(loc = location) {
  const host = loc.hostname.toLowerCase();
  const first = host.split(".")[0];
  if (SCHOOLS[first] && !isPreviewHost(host)) return first;
  if (!isPreviewHost(host)) return null;
  try {
    const asked = new URLSearchParams(loc.search).get("school");
    if (asked !== null) {
      if (SCHOOLS[asked]) localStorage.setItem(PREF_KEY, asked);
      else localStorage.removeItem(PREF_KEY);
    }
    const saved = localStorage.getItem(PREF_KEY);
    return SCHOOLS[saved] ? saved : null;
  } catch {
    return null;
  }
}

export const school = SCHOOLS[schoolIdFor()] ?? null;
export const siteName = school?.siteName ?? "Code and Make Lab";

// A school edition's own class code wins over the general one, if it sets one.
export function schoolCode(name, fallback) {
  return school && typeof school[name] === "string" ? school[name] : fallback;
}
if (school) document.documentElement.dataset.school = school.id;
