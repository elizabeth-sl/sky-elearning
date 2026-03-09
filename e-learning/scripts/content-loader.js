// scripts/content-loader.js
// Dynamically loads courses, modules, and lessons from Markdown files for the e-learning platform

// Utility to fetch and parse frontmatter and markdown content
async function fetchMarkdown(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  const text = await res.text();
  // Simple frontmatter parser (YAML between --- lines)
  const match = text.match(/^---([\s\S]*?)---([\s\S]*)$/);
  if (!match) return { attributes: {}, body: text };
  const yaml = match[1];
  const body = match[2];
  const attributes = {};
  yaml.split(/\r?\n/).forEach(line => {
    const idx = line.indexOf(":");
    if (idx > -1) {
      const key = line.slice(0, idx).trim();
      let value = line.slice(idx + 1).trim();
      // Remove quotes if present
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      attributes[key] = value;
    }
  });
  return { attributes, body };
}

// Load all courses and render them
async function loadCourses() {
  const grid = document.getElementById('coursesGrid');
  if (!grid) return;
  // List all course markdown files (assume .md extension)
  const courseList = await fetch('content/courses/index.json').then(r => r.json());
  grid.innerHTML = '';
  for (const courseFile of courseList) {
    const { attributes } = await fetchMarkdown(`content/courses/${courseFile}`);
    const card = document.createElement('div');
    card.className = 'course-card';
    card.innerHTML = `
      <img src="${attributes.image || 'assets/default-course.jpg'}" alt="${attributes.title}" class="course-img" />
      <h2>${attributes.title}</h2>
      <p>${attributes.description || ''}</p>
      <a href="course.html?course=${encodeURIComponent(attributes.title)}" class="btn">View Course</a>
    `;
    grid.appendChild(card);
  }
}

// Load modules and lessons for a course
async function loadCoursePage(courseTitle) {
  const modulesList = await fetch('content/modules/index.json').then(r => r.json());
  const lessonsList = await fetch('content/lessons/index.json').then(r => r.json());
  const modules = [];
  for (const moduleFile of modulesList) {
    const { attributes } = await fetchMarkdown(`content/modules/${moduleFile}`);
    if (attributes.course === courseTitle) {
      modules.push(attributes);
    }
  }
  // Render modules and their lessons
  const container = document.getElementById('modulesContainer');
  container.innerHTML = '';
  for (const mod of modules) {
    const modDiv = document.createElement('div');
    modDiv.className = 'module-block';
    modDiv.innerHTML = `<h3>${mod.title}</h3>`;
    // List lessons for this module
    const lessons = [];
    for (const lessonFile of lessonsList) {
      const { attributes } = await fetchMarkdown(`content/lessons/${lessonFile}`);
      if (attributes.course === courseTitle && attributes.module === mod.title) {
        lessons.push(attributes);
      }
    }
    for (const lesson of lessons) {
      const lessonLink = document.createElement('a');
      lessonLink.href = `lesson.html?lesson=${encodeURIComponent(lesson.title)}`;
      lessonLink.className = 'lesson-link';
      lessonLink.textContent = lesson.title;
      modDiv.appendChild(lessonLink);
    }
    container.appendChild(modDiv);
  }
}

// Load a lesson page
async function loadLessonPage(lessonTitle) {
  const lessonsList = await fetch('content/lessons/index.json').then(r => r.json());
  let lessonFile = null;
  for (const lf of lessonsList) {
    const { attributes } = await fetchMarkdown(`content/lessons/${lf}`);
    if (attributes.title === lessonTitle) {
      lessonFile = lf;
      break;
    }
  }
  if (!lessonFile) return;
  const { attributes, body } = await fetchMarkdown(`content/lessons/${lessonFile}`);
  document.getElementById('lessonTitle').textContent = attributes.title;
  document.getElementById('lessonCourse').textContent = attributes.course;
  document.getElementById('lessonModule').textContent = attributes.module;
  if (attributes.video) {
    document.getElementById('lessonVideo').innerHTML = `<video src="${attributes.video}" controls style="width:100%"></video>`;
  }
  document.getElementById('lessonBody').innerHTML = marked.parse(body);
  if (attributes.resources) {
    const resDiv = document.getElementById('lessonResources');
    resDiv.innerHTML = '';
    for (const res of attributes.resources.split(',')) {
      const link = document.createElement('a');
      link.href = res.trim();
      link.textContent = res.split('/').pop();
      link.target = '_blank';
      resDiv.appendChild(link);
    }
  }
}

window.ContentLoader = { loadCourses, loadCoursePage, loadLessonPage };
