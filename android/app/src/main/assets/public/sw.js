/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "9fd51136bde454dd84a41c66632ecc71"
  }, {
    "url": "pwa-512x512.png",
    "revision": "a1246134f5fd1a03ebf317353104050d"
  }, {
    "url": "pwa-192x192.png",
    "revision": "bf7c2a6cac3bc075fee0c432560299f3"
  }, {
    "url": "index.html",
    "revision": "2186a47da6480bf2b1d2058b6acf4577"
  }, {
    "url": "icon.svg",
    "revision": "1a06303561889cdfd3f6041ebfa84c52"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "bade76b31b1fe4618df8ffd9bba1bb00"
  }, {
    "url": "src/assets/images/hero_heirloom_journal_1797019601242.jpg",
    "revision": "62ba10aff7d7ba0fb7ebc61ee7dca90c"
  }, {
    "url": "src/assets/images/chapter_love_marriage_1797019601965.jpg",
    "revision": "c55adddbe9dc599d8e51e91acae1304b"
  }, {
    "url": "src/assets/images/chapter_childhood_keepsake_1797019601835.jpg",
    "revision": "afa3ad1d0b07ec5660e11f97c228a989"
  }, {
    "url": "src/assets/images/cartoon_family_backdrop_1797022559499.jpg",
    "revision": "9abc38e347edfed4745a692b935ddf4a"
  }, {
    "url": "src/assets/images/cartoon_chapter_wisdom_1797022559057.jpg",
    "revision": "09e263a511b3adb9000e410e8b668432"
  }, {
    "url": "src/assets/images/cartoon_chapter_teens_1797022557442.jpg",
    "revision": "c6cd377ee0f507701a2fccf7f3cbfbf1"
  }, {
    "url": "src/assets/images/cartoon_chapter_family_1797022558799.jpg",
    "revision": "64585a9c9eeb23b5472bed83f0d9b676"
  }, {
    "url": "src/assets/images/cartoon_chapter_childhood_1797022557647.jpg",
    "revision": "2829abf381d9b9891c5b512c0f0ca927"
  }, {
    "url": "src/assets/images/cartoon_chapter_adulthood_1797022558386.jpg",
    "revision": "b72389aa6951ce8a3ae5ed873b219eca"
  }, {
    "url": "src/assets/images/app_icon_emblem_1797019600608.jpg",
    "revision": "7bfa9f63814de1bd578692df3ea80b24"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/purify.es-BE41VYJF.js",
    "revision": null
  }, {
    "url": "assets/index.es-CRJ8jtez.js",
    "revision": null
  }, {
    "url": "assets/index-nTNAQY10.js",
    "revision": null
  }, {
    "url": "assets/index-DBDdhq8x.css",
    "revision": null
  }, {
    "url": "assets/html2canvas-XHhAEAH5.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "bade76b31b1fe4618df8ffd9bba1bb00"
  }, {
    "url": "icon.svg",
    "revision": "1a06303561889cdfd3f6041ebfa84c52"
  }, {
    "url": "pwa-192x192.png",
    "revision": "bf7c2a6cac3bc075fee0c432560299f3"
  }, {
    "url": "pwa-512x512.png",
    "revision": "a1246134f5fd1a03ebf317353104050d"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "9fd51136bde454dd84a41c66632ecc71"
  }, {
    "url": "manifest.webmanifest",
    "revision": "2a5b02a4409fc193f6fb73ba07dc5915"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
