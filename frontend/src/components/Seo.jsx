import { useEffect } from 'react';

const BASE_URL = 'https://www.ticketnova.website';

export default function Seo({ title, description }) {
  useEffect(() => {
    if (title) document.title = title;

    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);

      let og = document.querySelector('meta[property="og:description"]');
      if (!og) {
        og = document.createElement('meta');
        og.setAttribute('property', 'og:description');
        document.head.appendChild(og);
      }
      og.setAttribute('content', description);
    }

    if (title) {
      let ogTitle = document.querySelector('meta[property="og:title"]');
      if (!ogTitle) {
        ogTitle = document.createElement('meta');
        ogTitle.setAttribute('property', 'og:title');
        document.head.appendChild(ogTitle);
      }
      ogTitle.setAttribute('content', title);
    }

    const path = window.location.pathname || '/';
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', BASE_URL + path);
  }, [title, description]);

  return null;
}