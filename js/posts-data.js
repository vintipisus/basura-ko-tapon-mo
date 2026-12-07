const BLOG_POSTS = [
  {
    id: "welcome-to-our-blog",
    title: "Welcome to Our Project Blog",
    date: "December 7, 2026",
    author: "Your Name",
    tag: "General",
    readTime: "2 min read",
    excerpt: "An introduction to our website, why we built it from scratch, and what we will be sharing here.",
    content: `
      <p>Welcome to our custom-built static blog! Instead of relying on a heavy drag-and-drop template, we coded this site from scratch using clean HTML, CSS, and JavaScript.</p>
      <h2>How It Works</h2>
      <p>All articles are stored in a structured JavaScript data file and rendered dynamically onto a single reusable post template. This keeps the codebase lightweight, fast, and easy to deploy via GitHub Pages.</p>
      <p>Stay tuned for upcoming entries!</p>
    `
  },
  {
    id: "second-article-sample",
    title: "Lessons Learned Building a Static Site",
    date: "December 7, 2026",
    author: "Your Name",
    tag: "Web Dev",
    readTime: "3 min read",
    excerpt: "Key takeaways on structuring folders, handling relative paths, and setting up a smooth local workflow.",
    content: `
      <p>Organizing a project properly before writing the first line of HTML saves a lot of debugging later on.</p>
      <h2>Key Takeaways</h2>
      <ul>
        <li>Keep <code>index.html</code> at the root level for seamless GitHub Pages deployment.</li>
        <li>Always use relative paths so assets load properly regardless of the repository URL.</li>
        <li>Reuse templates to avoid duplicating navigation bars and footers across pages.</li>
      </ul>
    `
  }
];