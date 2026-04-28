/**
 * Seed Script — run with: node seed.js
 * Creates admin, author, categories, and sample blog posts
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Blog = require('./models/Blog');
const Category = require('./models/Category');
const Comment = require('./models/Comment');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/blogplatform';

const categories = [
  { name: 'Technology', icon: '💻', color: '#3b82f6', description: 'Latest in tech, software, and hardware' },
  { name: 'Design', icon: '🎨', color: '#ec4899', description: 'UI/UX, graphic design, and creativity' },
  { name: 'Science', icon: '🔬', color: '#10b981', description: 'Discoveries, research, and breakthroughs' },
  { name: 'Business', icon: '📈', color: '#f59e0b', description: 'Startups, strategy, and entrepreneurship' },
  { name: 'Lifestyle', icon: '🌿', color: '#8b5cf6', description: 'Health, travel, and personal growth' },
  { name: 'Culture', icon: '🎭', color: '#ef4444', description: 'Arts, music, and society' },
];

const sampleContent = `## Introduction

This is a sample blog post demonstrating the Inkwell blogging platform. It supports **Markdown** formatting with *italic*, **bold**, and \`inline code\`.

## Key Features

- Beautiful, responsive design
- Full Markdown support with syntax highlighting
- Categories and tags system
- Comment threading
- Dark mode support

## Code Example

\`\`\`javascript
const express = require('express');
const app = express();

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from Inkwell!' });
});
\`\`\`

## Conclusion

Inkwell provides a complete blogging experience built on the modern MERN stack. Write, publish, and connect with readers worldwide.

> "The scariest moment is always just before you start." — Stephen King
`;

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Blog.deleteMany({}),
      Category.deleteMany({}),
      Comment.deleteMany({})
    ]);
    console.log('🗑️  Cleared existing data');

    // Create users
    const adminUser = await User.create({
      username: 'admin',
      email: 'admin@demo.com',
      password: 'admin123',
      role: 'admin',
      bio: 'Platform administrator',
    });

    const authorUser = await User.create({
      username: 'janedoe',
      email: 'author@demo.com',
      password: 'author123',
      role: 'author',
      bio: 'Passionate writer covering tech and design.',
    });

    const regularUser = await User.create({
      username: 'reader',
      email: 'user@demo.com',
      password: 'user123',
      role: 'user',
      bio: 'Avid reader and learner.',
    });

    console.log('👥 Created 3 users');

    // Create categories
    const createdCats = await Category.create(
      categories.map(c => ({ ...c, createdBy: adminUser._id }))
    );
    console.log(`🗂️  Created ${createdCats.length} categories`);

    // Create sample blogs
    const blogs = [];
    for (let i = 0; i < 12; i++) {
      const cat = createdCats[i % createdCats.length];
      const blog = await Blog.create({
        title: `${cat.name}: ${['The Future of', 'Getting Started with', 'Advanced Guide to', 'Understanding'][i % 4]} ${['Web Development', 'Machine Learning', 'Design Systems', 'Cloud Computing'][i % 4]}`,
        content: sampleContent,
        category: cat._id,
        author: i % 3 === 0 ? adminUser._id : authorUser._id,
        tags: ['tutorial', cat.name.toLowerCase(), 'guide'],
        status: i < 10 ? 'published' : 'draft',
        featured: i < 2,
        views: Math.floor(Math.random() * 1000),
      });
      blogs.push(blog);
    }

    console.log(`📝 Created ${blogs.length} blog posts`);

    // Add sample comments
    for (let i = 0; i < 5; i++) {
      const comment = await Comment.create({
        content: `Great article! This really helped me understand the concepts better. Thanks for sharing! #${i + 1}`,
        author: regularUser._id,
        blog: blogs[i]._id,
      });
      await Blog.findByIdAndUpdate(blogs[i]._id, { $push: { comments: comment._id } });
    }

    console.log('💬 Created sample comments');

    console.log('\n✅ Seed complete!\n');
    console.log('─────────────────────────────────');
    console.log('🔑 Demo Credentials:');
    console.log('   Admin:  admin@demo.com  / admin123');
    console.log('   Author: author@demo.com / author123');
    console.log('   User:   user@demo.com   / user123');
    console.log('─────────────────────────────────\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
