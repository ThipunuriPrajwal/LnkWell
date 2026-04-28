# ✒️ Inkwell — MERN Blogging Platform

A production-ready blogging platform built with MongoDB, Express.js, React.js, and Node.js.

---

## 📋 Features

- **Authentication**: JWT-based signup/login with role protection (Admin / Author / User)
- **Blog Management**: Create, edit, delete posts with Markdown editor and live preview
- **Categories & Tags**: Browse and filter by category/tag
- **Search**: Full-text search across titles, tags, excerpts
- **Interactions**: Like/unlike posts, bookmark, threaded comments
- **User Profiles**: Avatar, bio, social links, article portfolio
- **Admin Dashboard**: Manage users (roles, ban), blogs, and categories
- **Dark Mode**: Full theme toggle persisted to localStorage
- **Responsive**: Mobile-first design

---

## 📁 Folder Structure

```
blogplatform/
├── backend/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── blogController.js
│   │   ├── categoryController.js
│   │   ├── commentController.js
│   │   ├── userController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js          # JWT protect / authorize
│   │   ├── upload.js        # Multer image upload
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Blog.js
│   │   ├── Category.js
│   │   └── Comment.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── blogs.js
│   │   ├── categories.js
│   │   ├── comments.js
│   │   ├── users.js
│   │   └── admin.js
│   ├── uploads/             # Uploaded images (auto-created)
│   ├── .env.example
│   ├── seed.js
│   └── server.js
│
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── api/
        │   └── index.js       # Axios API client
        ├── components/
        │   ├── blog/
        │   │   ├── BlogCard.js
        │   │   └── BlogCard.css
        │   └── common/
        │       ├── Navbar.js / Navbar.css
        │       └── Footer.js / Footer.css
        ├── context/
        │   ├── AuthContext.js
        │   └── ThemeContext.js
        ├── pages/
        │   ├── HomePage.js
        │   ├── BlogDetailPage.js
        │   ├── CreateBlogPage.js
        │   ├── EditBlogPage.js
        │   ├── ProfilePage.js
        │   ├── EditProfilePage.js
        │   ├── AdminDashboard.js
        │   ├── LoginPage.js
        │   ├── RegisterPage.js
        │   ├── CategoryPage.js
        │   ├── SearchPage.js
        │   ├── SavedBlogsPage.js
        │   └── NotFoundPage.js
        ├── App.js
        ├── index.js
        └── index.css
```

---

## 🚀 Setup & Running

### Prerequisites

- **Node.js** v16 or higher
- **MongoDB** (local: `mongodb://localhost:27017` or MongoDB Atlas cloud)
- **npm** or **yarn**

---

### Step 1 — Clone / Extract the project

```bash
# If using the zip:
unzip blogplatform.zip
cd blogplatform
```

---

### Step 2 — Backend Setup

```bash
cd backend
npm install
```

Create your `.env` file:
```bash
cp .env.example .env
```

Edit `.env`:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/blogplatform
JWT_SECRET=change_this_to_a_long_random_string_in_production
JWT_EXPIRE=7d
NODE_ENV=development
```

*(Optional) For image upload via Cloudinary, add your Cloudinary credentials.
Otherwise images are stored locally in the `uploads/` folder — no extra config needed.*

---

### Step 3 — Seed the Database

```bash
cd backend
node seed.js
```

This creates:
- 3 demo users (admin, author, reader)
- 6 categories
- 12 sample blog posts
- Sample comments

**Demo login credentials:**
| Role   | Email              | Password  |
|--------|--------------------|-----------|
| Admin  | admin@demo.com     | admin123  |
| Author | author@demo.com    | author123 |
| User   | user@demo.com      | user123   |

---

### Step 4 — Start the Backend

```bash
cd backend
npm run dev   # development with nodemon
# or
npm start     # production
```

Server runs on: **http://localhost:5000**

---

### Step 5 — Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm start
```

Frontend runs on: **http://localhost:3000**

The frontend proxies API requests to `http://localhost:5000` automatically.

---

## 🔌 API Reference

### Auth
| Method | Endpoint              | Auth | Description        |
|--------|-----------------------|------|--------------------|
| POST   | /api/auth/register    | —    | Register user      |
| POST   | /api/auth/login       | —    | Login, get token   |
| GET    | /api/auth/me          | ✓    | Current user       |
| PUT    | /api/auth/updatepassword | ✓ | Change password    |

### Blogs
| Method | Endpoint              | Auth      | Description               |
|--------|-----------------------|-----------|---------------------------|
| GET    | /api/blogs            | Optional  | List blogs (filter/page)  |
| GET    | /api/blogs/trending   | —         | Top 5 by views            |
| GET    | /api/blogs/:slug      | Optional  | Single blog               |
| POST   | /api/blogs            | Author+   | Create blog               |
| PUT    | /api/blogs/:id        | Owner/Admin | Update blog             |
| DELETE | /api/blogs/:id        | Owner/Admin | Delete blog             |
| POST   | /api/blogs/:id/like   | ✓         | Toggle like               |

### Categories
| Method | Endpoint                | Auth  | Description      |
|--------|-------------------------|-------|------------------|
| GET    | /api/categories         | —     | All categories   |
| GET    | /api/categories/:slug   | —     | Single category  |
| POST   | /api/categories         | Admin | Create           |
| PUT    | /api/categories/:id     | Admin | Update           |
| DELETE | /api/categories/:id     | Admin | Delete           |

### Comments
| Method | Endpoint              | Auth | Description     |
|--------|-----------------------|------|-----------------|
| GET    | /api/comments/:blogId | —    | Blog comments   |
| POST   | /api/comments/:blogId | ✓    | Add comment     |
| PUT    | /api/comments/:id     | Owner | Edit comment   |
| DELETE | /api/comments/:id     | Owner/Admin | Delete    |

### Users
| Method | Endpoint                    | Auth  | Description      |
|--------|-----------------------------|-------|------------------|
| GET    | /api/users/:username        | —     | Public profile   |
| PUT    | /api/users/profile          | ✓     | Update profile   |
| POST   | /api/users/save/:blogId     | ✓     | Save/unsave      |
| GET    | /api/users/me/saved         | ✓     | Saved blogs      |
| GET    | /api/users                  | Admin | All users        |
| PUT    | /api/users/:id/role         | Admin | Change role      |
| PUT    | /api/users/:id/toggle-status | Admin | Ban/unban       |

### Admin
| Method | Endpoint        | Auth  | Description         |
|--------|-----------------|-------|---------------------|
| GET    | /api/admin/stats | Admin | Dashboard stats    |

---

## 🌐 Deployment

### Backend (Railway / Render / Heroku)
1. Set all `.env` variables as environment variables
2. Use MongoDB Atlas URI for `MONGODB_URI`
3. Set `NODE_ENV=production`

### Frontend (Vercel / Netlify)
1. Set `REACT_APP_API_URL=https://your-backend.railway.app/api`
2. Deploy the `frontend` folder

---

## 🛠️ Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | React 18, React Router 6, Axios         |
| Styling   | Custom CSS with CSS variables           |
| Backend   | Node.js, Express.js                     |
| Database  | MongoDB with Mongoose ODM               |
| Auth      | JWT (jsonwebtoken) + bcryptjs           |
| Upload    | Multer (local) / Cloudinary (optional)  |
| Markdown  | react-markdown + remark-gfm             |

---

## 📝 License

MIT — free to use and modify.
