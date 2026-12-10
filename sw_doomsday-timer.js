/* Doomsday Timer - Service Worker מינימלי: נדרש כדי שכרום יציע התקנה. לא שומר קבצים בזיכרון. */
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(){});
