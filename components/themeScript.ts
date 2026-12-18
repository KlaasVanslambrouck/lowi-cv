// Blokkerende inline scripts die vóór de eerste paint draaien. Ze zetten op
// <html> wat CSS nodig heeft om meteen juist te tekenen, zodat er geen flits
// is tussen de server-HTML en de hydratie:
// - data-cv-theme: bewaarde keuze ("cv-theme"), anders het systeemthema;
// - data-beweging: bewaarde keuze ("cv-beweging"), anders prefers-reduced-motion;
// - data-js: er draait JavaScript (zonder dit attribuut verbergt de CSS de
//   knoppen die JS nodig hebben en toont ze het menu als gewone links).
// Gebruikt door components/RootDocument.tsx (alle pagina's) en
// components/SiteNotFound.tsx (de 404, die buiten de layouts rendert).
// Bewust ES5 en zonder afhankelijkheden: het script staat letterlijk in de HTML.

export const THEME_STORAGE_KEY = "cv-theme";
export const BEWEGING_STORAGE_KEY = "cv-beweging";

const KERN = `var d=document.documentElement,m=window.matchMedia,t=null,b=null;d.setAttribute("data-js","");try{t=localStorage.getItem("${THEME_STORAGE_KEY}");b=localStorage.getItem("${BEWEGING_STORAGE_KEY}")}catch(e){}if(t!=="dark"&&t!=="light")t=m&&m("(prefers-color-scheme: light)").matches?"light":"dark";d.setAttribute("data-cv-theme",t);if(b!=="aan"&&b!=="uit")b=m&&m("(prefers-reduced-motion: reduce)").matches?"uit":"aan";d.setAttribute("data-beweging",b);`;

// /beheer en /prototype delen RootDocument maar horen niet bij het redesign:
// daar blijft alles zoals het was (geen attributen).
export const THEME_SCRIPT = `(function(){try{if(/^\\/(beheer|prototype)(\\/|$)/.test(location.pathname))return;${KERN}}catch(e){}})();`;

export const NOT_FOUND_TITLE_EN = "Page not found | Klaas Vanslambrouck";

// De 404 kent zijn taal niet op de server (één global-not-found voor beide
// root layouts). Onder /en zet het script de taal, het zichtbare blok
// (data-taal, zie styles/siteStatus.module.css) en de titel.
// De titel komt van Next (metadata) en kan na dit script nog in de head
// belanden; een MutationObserver houdt hem daarom Engels.
export const NOT_FOUND_SCRIPT = `(function(){try{${KERN}if(/^\\/en(\\/|$)/.test(location.pathname)){d.lang="en";d.setAttribute("data-taal","en");var T=${JSON.stringify(NOT_FOUND_TITLE_EN)},s=function(){if(document.title!==T)document.title=T};s();if(window.MutationObserver)new MutationObserver(s).observe(d,{childList:true,subtree:true,characterData:true})}}catch(e){}})();`;
