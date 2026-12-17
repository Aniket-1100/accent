/* =====================================================================
   ACCENT trainee portfolio: SITE CONTENT (edit this file to update the website)
   =====================================================================
   Everything here is plain JavaScript data. Edit the text between the quotes and save.
   Keep the commas, quotes and brackets as they are. See README.md for the full guide.

   WHAT LIVES HERE
   - profile ........ name, first name, roles (the typing words), location, email, phone, WhatsApp,
                      CV link, availability badge, social links, GitHub username, live web address
   - hero ........... slideshow photos, seconds per photo (interval), fade time, paragraph under the name
   - particles ...... the particle name in the hero (see PARTICLE HEADLINE below)
   - terminal ....... the terminal window between My Skills and My Projects (see TERMINAL below)
   - footerAbout .... the short text in the footer's first column
   - skills ......... the skill bars in About Me (value 0–100)
   - stats .......... the 3 counters under the skill bars (DEMO NUMBERS)
   - training ....... the 2 Education & Training cards
   - services ....... the 6 "What I Can Do for You" cards (icon: see the list in that block)
   - projects ....... the 3 projects (images, tech tags, live / code links, trainer quote, terminal folder name)
   - testimonials ... the 4 feedback quotes
   - videoSrc ....... the "Watch my intro video" film (see INTRO FILM below), videoPoster, videoVertical

   PARTICLE HEADLINE (particles)
     On desktops with a mouse the hero name is drawn from tiny squares that scatter away from the pointer.
     scatterRadius  how far from the pointer squares are pushed, in px (20–200; 90)
     returnSpeed    how quickly they ease home (0.02 slow – 0.30 fast; 0.08)
     size           square size in px (1–4; 2)       gap  space between square centres in px (2–6; 3)
     accentShare    share of squares in the accent colour (0–0.30; 0.08 = 8%)
     Touch devices, phones, reduced motion and old browsers show the normal name instead.
     Try the settings live in demo/particle-headline.html.

   TERMINAL (terminal)
     A dark terminal window that types itself when it scrolls into view (plain text with reduced motion).
     title: the window title ({user} = the first name in small letters).
     script: one { cmd, out } per command. cmd is typed after "$ ", out appears at once. Tokens in out:
       {name}, {firstName}, {location}, {city} (location before the comma),
       {status}   the availability text (profile.availability),
       {projects} one link per project, named after projects[].folder, that jumps to the project.

   INTRO FILM (videoSrc, videoPoster, videoVertical)
     A 15-second explainer (music, no speech) plays in the pop-up as a normal video file: videoSrc is the
     1080×1080 MP4, videoPoster the picture shown before it plays (its final frame), videoVertical the 1080×1920
     version for Instagram Reels / WhatsApp Status (shared by hand, not shown on the page).
     The film is made in film/explainer/ (HyperFrames + GSAP): edit src/template.html there and re-render with
     "bash src/render.sh" (see README.md). If you change the words in the film, also update the text under the video
     in index.html (#videoText and #videoDesc). Upload only the files in film/ (the MP4s and posters), never film/explainer/.

   TEXT TOKENS
     {name}, {firstName} and {location} inside hero.intro and footerAbout are filled in from profile.

   AVAILABILITY BADGE
     profile.availability.open: true shows the green "● Available …" badge (hero + footer) with your text;
     false shows a grey "● Currently not available".

   LATEST ON GITHUB
     profile.githubUsername: '' keeps it off. With a username, the 3 most recently updated public repos
     appear under My Projects (loaded from GitHub; hidden if the name is wrong or GitHub can't be reached).

   PHOTOS
     Each photo fades in when it scrolls into view (instantly with reduced motion). Nothing to set here.
     Put your own photos in images/ with the file names used below. Until a file exists, the
     Unsplash "fallback" photo is shown, in a size that suits the screen. "focus" moves the crop
     ("50% 50%" = centre, "50% 20%" = top).
     Export your own photos at about 2x the size they are shown, as WebP (or a well-compressed JPG),
     each under 200 KB: hero 1920 px wide, project images 1100 px wide, training photos 900 x 900,
     about photo 900 px wide, avatars 160 x 160, og-image.jpg 1200 x 630.
     Files to add: images/hero-1.jpg … hero-3.jpg, about.jpg, training.jpg, education.jpg,
     project-1a.jpg … project-3b.jpg, trainer.jpg, feedback-2.jpg … feedback-4.jpg, og-image.jpg;
     files/simran-kaur-cv.pdf, files/training-certificate.pdf, files/degree.pdf.

   LINKS THAT ARE NOT SET YET
     "#" (socials) or '' (project liveUrl / repoUrl) means "not set": the link stays without opening anything
     (social icons) or is hidden (project links).

   CHECKING THE LOCAL-TIME LINE AT ANOTHER TIME
     Add ?now=2026-12-16T19:30 to the page address (time in the trainee's city, Asia/Kolkata).

   ---------------------------------------------------------------------
   HAND-MAINTAINED COPIES (written in other files, update them by hand too)
   ---------------------------------------------------------------------
   The page fills names, email, phone, WhatsApp, location, social and CV links in from "profile",
   and builds the skills, stats, cards, terminal, projects and feedback from this file. These copies
   are written elsewhere (they show without JavaScript, or are read by search engines / link previews):
   - index.html <head>: meta description, og:title, og:description (name, role, location), the canonical
     and og:url / og:image address (profile.siteUrl), the theme-color hex and the favicon (letter + hex)
   - index.html <head>: the structured data (<script type="application/ld+json">: name, job title,
     location, email, the live address and "sameAs" social links)
   - robots.txt and sitemap.xml: the live address (profile.siteUrl)
   - images/icons/apple-touch-icon.png: the "S" icon (letter + colour)
   - index.html: the no-JavaScript copy of every section (hero name and text, skills, stats, training
     cards, skill cards, terminal transcript, projects, feedback, footer contact details and social links)
   ===================================================================== */

window.ACCENT_DATA = {

  /* ---------------- PROFILE ---------------- */
  profile: {
    name: 'Simran Kaur',
    firstName: 'Simran',                         // the hero shows the first name and the rest of the name on two lines
    roles: ['Trainee Web Developer', 'UI Designer', 'Freelancer', 'Problem Solver'],   // the typing words in the hero
    location: 'Sangrur, Punjab',
    email: 'simran.demo@example.com',            // TODO: the trainee's real email
    phone: { display: '+91 98036 78818', tel: '+919803678818' },   // TODO: the trainee's own phone number
    whatsapp: '919803678818',                    // wa.me number: country code + number, no "+" or spaces
    cvUrl: 'files/simran-kaur-cv.pdf',
    availability: { open: true, text: 'Available for internships & junior roles' },
    socials: {                                   // full profile links; "#" = not set yet
      github: '#',
      linkedin: '#',
      instagram: '#'
    },
    githubUsername: '',                          // e.g. 'simrankaur': shows her 3 latest public repos under My Projects
    siteUrl: 'https://example.com/simran/'       // TODO: the live web address (ending in "/")
  },

  /* ---------------- HERO ---------------- */
  hero: {
    interval: 6,                                 // seconds per photo
    fade: 0.8,                                   // seconds each photo takes to fade in (keep it shorter than "interval")
    intro: 'From {location}. I design and build clean, responsive websites, and I’m learning something new every single day.',
    slides: [
      // Stand-ins until images/hero-1…3.jpg exist: a desk with code on a laptop, hands typing, a bright workspace
      { src: 'images/hero-1.jpg', fallback: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1920&q=80' },
      { src: 'images/hero-2.jpg', fallback: 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&w=1920&q=80' },
      { src: 'images/hero-3.jpg', fallback: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1920&q=80' }
    ]
  },

  /* ---------------- PARTICLE HEADLINE (hero name, desktop with a mouse) ---------------- */
  particles: { scatterRadius: 90, returnSpeed: 0.08, size: 2, gap: 3, accentShare: 0.08 },

  /* ---------------- TERMINAL (between My Skills and My Projects) ---------------- */
  terminal: {
    title: '{user}@portfolio: ~',
    script: [
      { cmd: 'whoami', out: '{name} – Trainee Web Developer, {city}' },
      { cmd: 'cat skills.txt', out: 'HTML5 · CSS3 · JavaScript · Bootstrap · Git · SEO' },
      { cmd: 'ls projects/', out: '{projects}' },
      { cmd: 'echo $STATUS', out: '{status}' }
    ]
  },

  footerAbout: 'Trainee Web Developer from {location}. Open to internships, junior roles and freelance website projects.',

  /* ---------------- SKILL BARS (About Me) ---------------- */
  skills: [
    { name: 'HTML5 & CSS3', value: 90 },
    { name: 'Responsive Design', value: 85 },
    { name: 'Bootstrap', value: 80 },
    { name: 'JavaScript', value: 70 },
    { name: 'Git & GitHub', value: 65 },
    { name: 'Basic SEO', value: 60 }
  ],

  /* ---------------- STATS (under the skill bars) ----------------
     DEMO NUMBERS – replace with the trainee's real numbers. */
  stats: {
    projectsBuilt: 12,
    certificates: 3,
    codingHours: 500
  },

  /* ---------------- EDUCATION & TRAINING (2 cards) ---------------- */
  training: [
    {
      title: 'Web Development Training',
      meta: 'Professional Training Program · 2026 – Present',
      bio: [
        'Hands-on training in modern front-end development, covering semantic HTML, CSS layouts with Flexbox and Grid, JavaScript basics and responsive design.',
        'Every module ends with a real project, reviewed by experienced developers, so I learn to write clean code and meet real deadlines.'
      ],
      link: { text: 'View Certificate', url: 'files/training-certificate.pdf' },
      image: 'images/training.jpg',
      fallback: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&h=900&q=80',
      alt: 'Trainees learning web development on laptops during a training session'
    },
    {
      title: 'Bachelor of Computer Applications (BCA)',
      meta: 'Punjabi University, Patiala · 2022 – 2025',
      bio: [
        'Built a strong foundation in programming, databases, computer networks and software engineering.',
        'My final-year project was a responsive college event website, which is where my interest in web development really started.'
      ],
      link: { text: 'View Degree', url: 'files/degree.pdf' },
      image: 'images/education.jpg',
      fallback: 'https://images.unsplash.com/photo-1627556704302-624286467c65?auto=format&fit=crop&w=900&h=900&q=80',
      alt: 'Graduation cap held up in front of a university building'
    }
  ],

  /* ---------------- SKILL CARDS ("What I Can Do for You") ----------------
     icon: 'ui' | 'frontend' | 'landing' | 'responsive' | 'content' | 'seo'
     link: where "See Projects" goes ("#work" = the projects section) */
  services: [
    { icon: 'ui', title: 'UI Design', text: 'Clean, modern page layouts with good spacing, typography and colors that make a brand look professional.', link: '#work' },
    { icon: 'frontend', title: 'Front-End Development', text: 'Turning designs into working websites with semantic HTML, modern CSS and JavaScript.', link: '#work' },
    { icon: 'landing', title: 'Landing Pages', text: 'Single-page websites for businesses, events and offers, built to turn visitors into enquiries.', link: '#work' },
    { icon: 'responsive', title: 'Responsive Design', text: 'Websites that look and work perfectly on phones, tablets and desktops.', link: '#work' },
    { icon: 'content', title: 'Website Content', text: 'Writing clear, simple website text that explains what a business does and why customers should choose it.', link: '#work' },
    { icon: 'seo', title: 'Basic SEO', text: 'Page titles, descriptions, headings and fast-loading pages that help websites show up on Google.', link: '#work' }
  ],

  /* ---------------- PROJECTS ----------------
     Each project shows 2 images: shape 'tall' (2:3) or 'portrait' (4:5). Even projects are mirrored.
     tech: the "Built with" tags. liveUrl / repoUrl: '' = not set (the links are hidden). folder: the name in the terminal.
     longDescription: true narrows the description a little (for longer text).
     Stand-in photos until the real screenshots exist: Restaurant (a website on a monitor + a restaurant table),
     Fitness Studio (a fitness app on a phone + a modern gym), Coaching Institute (a courses website + students). */
  projects: [
    {
      title: 'Restaurant Website',
      folder: 'restaurant-website',                 // its folder name in the terminal (ls projects/)
      description: 'A 5-page website for a local restaurant, with a menu, photo gallery, table booking form and Google Maps location.',
      tech: ['HTML', 'CSS', 'JavaScript'],
      images: [
        { src: 'images/project-1a.jpg', fallback: 'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=1100&q=80', alt: 'Restaurant Website project screenshot: home page', shape: 'tall', focus: '50% 50%' },
        { src: 'images/project-1b.jpg', fallback: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1100&q=80', alt: 'Restaurant Website project screenshot: menu page', shape: 'portrait', focus: '50% 50%' }
      ],
      liveUrl: '',
      repoUrl: '',
      quote: 'Simran paid great attention to detail. The menu page is clean, loads fast and works perfectly on mobile. Great work for a first full project!',
      author: { name: 'Gurpreet Singh', role: 'Senior Developer & Trainer', image: 'images/trainer.jpg', fallback: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80' }
    },
    {
      title: 'Fitness Studio Landing Page',
      folder: 'fitness-landing',                 // its folder name in the terminal (ls projects/)
      description: 'A bold, one-page website for a gym, with class timings, trainer profiles, pricing plans and a WhatsApp enquiry button.',
      tech: ['HTML', 'CSS', 'Bootstrap'],
      images: [
        { src: 'images/project-2a.jpg', fallback: 'https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=1100&q=80', alt: 'Fitness Studio Landing Page project screenshot: hero section', shape: 'portrait', focus: '40% 50%' },
        { src: 'images/project-2b.jpg', fallback: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1100&q=80', alt: 'Fitness Studio Landing Page project screenshot: pricing plans on mobile', shape: 'tall', focus: '50% 50%' }
      ],
      liveUrl: '',
      repoUrl: '',
      quote: 'She understood the brief quickly and delivered a landing page that looks professional and is easy for customers to use.',
      author: { name: 'Gurpreet Singh', role: 'Senior Developer & Trainer', image: 'images/trainer.jpg', fallback: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80' }
    },
    {
      title: 'Coaching Institute Website',
      folder: 'coaching-institute',                 // its folder name in the terminal (ls projects/)
      description: 'A website for a coaching institute, with course details, a results section, student testimonials and an admission enquiry form.',
      longDescription: true,
      tech: ['HTML', 'CSS', 'JavaScript', 'Git'],
      images: [
        { src: 'images/project-3a.jpg', fallback: 'https://images.unsplash.com/photo-1559028012-481c04fa702d?auto=format&fit=crop&w=1100&q=80', alt: 'Coaching Institute Website project screenshot: courses page', shape: 'tall', focus: '35% 50%' },
        { src: 'images/project-3b.jpg', fallback: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1100&q=80', alt: 'Coaching Institute Website project screenshot: admission enquiry form', shape: 'portrait', focus: '60% 50%' }
      ],
      liveUrl: '',
      repoUrl: '',
      quote: 'Well-structured code and a smooth, responsive layout. Simran is improving fast with every project.',
      author: { name: 'Gurpreet Singh', role: 'Senior Developer & Trainer', image: 'images/trainer.jpg', fallback: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80' }
    }
  ],

  /* ---------------- FEEDBACK (testimonials) ---------------- */
  testimonials: [
    { quote: 'Simran is one of the most dedicated trainees in our batch. She asks the right questions and always delivers on time.', name: 'Gurpreet Singh', role: 'Trainer', image: 'images/trainer.jpg', fallback: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80' },
    { quote: 'She built a website for my bakery during her training. It looks great and customers now contact us directly on WhatsApp.', name: 'Manpreet Kaur', role: 'Bakery Owner', image: 'images/feedback-2.jpg', fallback: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&h=160&q=80' },
    { quote: 'Working with Simran on our group project was easy. She’s organised, helpful and writes clean code.', name: 'Arjun Mehta', role: 'Fellow Trainee', image: 'images/feedback-3.jpg', fallback: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80' },
    { quote: 'Quick learner with a good eye for design. She takes feedback well and applies it straight away.', name: 'Rohit Bansal', role: 'Team Lead', image: 'images/feedback-4.jpg', fallback: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=160&h=160&q=80' }
  ],

  /* ---------------- INTRO FILM (the "Watch my intro video" pop-up) ---------------- */
  videoSrc: 'film/simran-explainer-1080x1080.mp4',            // the film in the pop-up (square)
  videoPoster: 'film/simran-explainer-1080x1080-poster.jpg',  // shown before it plays
  videoVertical: 'film/simran-explainer-1080x1920.mp4'        // the vertical version for Reels / Status (not used on the page)
};
