// Splash screen: phone par (ya install ki hui app) app khulte hi AgriQuick ka poora logo, har baar app khulne par ek baar.
// React se pehle dikhna chahiye, isliye <head> ki chhoti script + globals.css (#aq-splash); JS ka bundle iska intezaar nahi karta.
//   logo load hone ke baad 1.4 second, aur kisi bhi haal mein 3.5 second mein hat jaata hai.
export const SPLASH_IMAGE = "/brand/splash.webp";

export const splashScript = `(function(){try{
var mq=function(q){return window.matchMedia(q).matches};
if(!(mq("(max-width: 767px)")||mq("(display-mode: standalone)")||navigator.standalone===true))return;
if(sessionStorage.getItem("aq-splash"))return;
sessionStorage.setItem("aq-splash","1");
var r=document.documentElement,done=false;
var close=function(){if(done)return;done=true;r.dataset.splash="out";setTimeout(function(){delete r.dataset.splash},300)};
r.dataset.splash="on";
setTimeout(close,3500);
var i=new Image();i.onload=function(){setTimeout(close,1400)};i.onerror=close;i.src="${SPLASH_IMAGE}";
}catch(e){delete document.documentElement.dataset.splash}})();`;
