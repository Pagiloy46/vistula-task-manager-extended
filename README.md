# Task Manager Extended

**Student ID:** 73201

**Application:** Task Manager Extended  
**Version:** 2.0.0

## Live Application

https://Pagiloy46.github.io/vistula-task-manager-extended/

## Project Description

Task Manager Extended is a web application that allows users to create, manage, categorize, filter, and track their daily tasks.

The application uses HTML, CSS, JavaScript, and Supabase as its backend database.

## Features

- Create new tasks
- Edit existing tasks
- Delete tasks
- Mark tasks as completed or incomplete
- Create and manage categories
- Assign categories to tasks
- Filter tasks by category
- Filter tasks by completion status
- Display task statistics

## Database Schema

The application uses two relational tables:

### categories

| Column | Type | Description |
|---|---|---|
| id | BIGINT | Primary key |
| name | TEXT | Category name |

### tasks

| Column | Type | Description |
|---|---|---|
| id | BIGINT | Primary key |
| title | TEXT | Task title |
| description | TEXT | Optional description |
| completed | BOOLEAN | Completion status |
| category_id | BIGINT | Foreign key referencing categories.id |
| created_at | TIMESTAMPTZ | Creation timestamp |

**Relationship:** One category can contain multiple tasks (one-to-many relationship).

## Supabase REST API

The application communicates with Supabase using its REST API.

Examples:

- `GET /categories?select=*`
- `POST /categories`
- `GET /tasks?select=*,categories(name)`
- `POST /tasks`
- `PATCH /tasks?id=eq.{id}`
- `DELETE /tasks?id=eq.{id}`

## Technologies

- HTML5
- CSS3
- JavaScript
- Supabase
- Git and GitHub
- GitHub Pages

## Project Files

- `index.html` – Main application interface
- `style.css` – Application styling
- `app.js` – Application logic and Supabase integration
- `config.json` – Supabase connection configuration
- `info.json` – Student and application information
- `database.sql` – Database schema, policies, and initial categories
- `statistics.html` – Project statistics page

## Team Contribution

The project includes a statistics page developed and integrated through a GitHub Pull Request.

### Pull Requests

- [PR #1 - Add task statistics page](https://github.com/Pagiloy46/vistula-task-manager-extended/pull/1)

**Contributor Student ID:** 73201