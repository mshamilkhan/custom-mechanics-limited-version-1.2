/*
  The blog is a separate WordPress install at custommechanicsltd.com/blogs/ —
  not part of this React app. Links to it must be plain <a href> links so the
  browser leaves the app and loads WordPress.

  On the live site a relative link is used. When running locally (npm run dev)
  WordPress isn't on your computer, so the live blog is opened instead.
*/
export const BLOG_URL = import.meta.env.DEV ? "https://custommechanicsltd.com/blogs/" : "/blogs/";
