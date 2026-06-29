# Weavebot - AI Workflow Builder

A visual, no-code AI pipeline builder inspired by n8n and Flowise. Drag and drop nodes on a canvas to build GenAI workflows with integrations for LLMs, APIs, Google services, Discord, Gmail, Notion, Airtable, and more.

## 🎯 Overview

Weavebot enables users to:
- Build visual AI workflows without writing code
- Connect multiple LLM providers (OpenAI, Anthropic, Gemini, Llama, Perplexity, AWS)
- Integrate with 10+ services (Gmail, Discord, Google Docs/Sheets/Forms, Notion, Airtable, etc.)
- Manage knowledge bases with file uploads (PDF, TXT, JSON, CSV)
- Create automations with webhook triggers
- Execute pipelines with real-time feedback

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool and dev server
- **React Router v6** - Client-side routing
- **@xyflow/react v12** - Visual node editor canvas
- **Zustand** - Global state management (auth, canvas state)
- **Axios** - HTTP client with JWT interceptor
- **React Hook Form** - Form state management for node configs
- **uuid** - Node ID generation
- **CSS Modules / Plain CSS** - Styling (no utility frameworks)

### Backend
- **FastAPI** - Python web framework
- **Motor** - Async MongoDB driver
- **PyMongo** - MongoDB ORM
- **python-jose** - JWT token generation and validation
- **Passlib + Bcrypt** - Password hashing
- **python-multipart** - File upload handling

### Database
- **MongoDB** - NoSQL database for users, pipelines, automations, knowledge bases

### Authentication
- **JWT (JSON Web Tokens)** - Stateless auth with access/refresh token rotation
- **HTTP-only cookies** - Secure token storage (recommended for production)

## 📁 Project Structure

```
├── weavebot-frontend/          # React frontend (Vite + React Router)
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js        # Axios instance + JWT interceptor
│   │   ├── store/
│   │   │   ├── authStore.js    # Zustand: user, token, auth state
│   │   │   └── canvasStore.js  # Zustand: nodes, edges, selected node
│   │   ├── components/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── NodeConfigPanel.jsx
│   │   │   └── nodes/          # All node type components
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Canvas.jsx      # Main visual editor
│   │   │   ├── Knowledge.jsx
│   │   │   └── Automations.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── weavebot-backend/           # FastAPI backend
│   ├── main.py                 # FastAPI app + routes setup
│   ├── database.py             # MongoDB connection (Motor async)
│   ├── utils.py                # JWT, password hashing utilities
│   ├── routers/
│   │   ├── auth.py             # /auth endpoints (login, register, refresh)
│   │   ├── pipelines.py        # /pipelines CRUD + execution
│   │   ├── knowledge.py        # /knowledge file uploads + retrieval
│   │   └── automations.py      # /automations + webhook triggers
│   ├── uploads/
│   │   └── knowledge/          # Uploaded files storage
│   ├── .env                    # MongoDB URI, JWT secret, env vars
│   └── requirements.txt        # Python dependencies
│
└── README.md                   # This file
```

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ and npm/yarn
- Python 3.9+
- MongoDB instance (Atlas or local)

### Backend Setup

```bash
cd weavebot-backend

# Install dependencies
pip install -r requirements.txt

# Create .env file
echo "MONGO_URI=mongodb://localhost:27017" > .env
echo "DB_NAME=weavebot" >> .env
echo "JWT_SECRET=your-secret-key-here" >> .env
echo "ACCESS_TOKEN_EXPIRE_MINUTES=15" >> .env
echo "REFRESH_TOKEN_EXPIRE_DAYS=7" >> .env

# Run server
python -m uvicorn main:app --reload --port 8000
```

Backend will be available at `http://localhost:8000`

### Frontend Setup

```bash
cd weavebot-frontend

# Install dependencies
npm install

# Create .env file (optional)
echo "VITE_API_URL=http://localhost:8000" > .env

# Run dev server
npm run dev
```

Frontend will be available at `http://localhost:5173`

## 📚 API Documentation

### Authentication
```
POST   /auth/register          # Create account
POST   /auth/login             # Login user
POST   /auth/refresh           # Refresh access token
GET    /auth/me                # Get current user
```

### Pipelines
```
GET    /pipelines              # List all pipelines
POST   /pipelines              # Create pipeline
GET    /pipelines/{id}         # Get pipeline with nodes/edges
PUT    /pipelines/{id}         # Update pipeline
DELETE /pipelines/{id}         # Delete pipeline
POST   /pipelines/{id}/run     # Execute pipeline
```

### Knowledge Bases
```
GET    /knowledge              # List knowledge bases
POST   /knowledge              # Create + upload files
GET    /knowledge/{id}         # Get knowledge base
DELETE /knowledge/{id}         # Delete knowledge base
POST   /knowledge/{id}/add-documents  # Add more files
```

### Automations
```
GET    /automations            # List automations
POST   /automations            # Create automation
GET    /automations/{id}       # Get automation
GET    /automations/{id}/run   # Trigger automation
DELETE /automations/{id}       # Delete automation
POST   /webhooks/automation/{webhook_id}  # Webhook trigger
```

## 🧩 Node Types

### Core Nodes
- **Input** - Define pipeline inputs
- **Output** - Collect pipeline outputs
- **Text** - Static text with variable interpolation
- **File** - File upload/processing

### LLM Nodes
- **OpenAI** - GPT-3.5, GPT-4, etc.
- **Anthropic** - Claude models
- **Google Gemini** - Gemini API
- **Llama** - Meta Llama models
- **Perplexity** - Perplexity AI
- **AWS** - Bedrock, SageMaker

### Integration Nodes
- **Gmail** - Send/read emails
- **Discord** - Send messages to webhooks
- **Google Docs** - Read/write documents
- **Google Sheets** - Query/update sheets
- **Google Forms** - Submit responses
- **Notion** - Create/read pages
- **Airtable** - Database operations
- **API** - Generic HTTP requests
- **Knowledge** - Query knowledge bases

## 🔐 Security

- JWT tokens with short expiration (15 min access, 7 day refresh)
- Password hashing with bcrypt
- CORS configured for frontend origin
- MongoDB auth with credentials
- File upload validation (type & size)
- SQL injection prevention via PyMongo

## 🎨 UI Features

- **Canvas Editor** - Infinite canvas with zoom/pan
- **Node Palette** - Categorized node browser
- **Real-time Preview** - See node config changes instantly
- **Minimap** - Navigate large workflows
- **Inline Editing** - Rename pipelines without modal
- **Dark/Light Theme** - (Extensible)
- **Responsive Design** - Works on desktop + tablet

## 📦 Available Scripts

### Frontend
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run format       # Format with Prettier
```

### Backend
```bash
python -m uvicorn main:app --reload           # Dev server
python -m uvicorn main:app --port 8000        # Production
pytest                                         # Run tests (if configured)
```

## 🐛 Troubleshooting

### Backend Connection Issues
- Check MongoDB URI in `.env`
- Verify network/firewall allows MongoDB Atlas connection
- Test: `python -c "import motor; print('Motor OK')"`

### CORS Errors
- Verify `allow_origins` in FastAPI CORS middleware
- Frontend URL should match backend whitelist

### JWT Errors
- Check JWT_SECRET is same in backend .env
- Verify token refresh logic in Axios interceptor
- Clear localStorage and re-login

### Node Execution Fails
- Check LLM API keys are configured
- Verify integration credentials are valid
- Review backend logs for detailed error

## 📖 Development Guide

### Adding a New Node Type

1. Create component in `src/components/nodes/YourNode.jsx`
2. Export node component and schema
3. Add to node palette in `Sidebar.jsx`
4. Update `canvasStore.js` if special state needed
5. Add handle definitions matching backend schema

### Extending the Canvas

- Modify `Canvas.jsx` for new UI elements
- Use `useReactFlow()` hook for programmatic control
- Check `@xyflow/react` docs for advanced features

### Adding Backend Routes

1. Create router file in `weavebot-backend/routers/`
2. Define Pydantic schemas
3. Implement route handlers
4. Include router in `main.py`
5. Update frontend API calls

## 🤝 Contributing

1. Create feature branch: `git checkout -b feature/amazing-feature`
2. Commit changes: `git commit -m 'Add amazing feature'`
3. Push to branch: `git push origin feature/amazing-feature`
4. Open Pull Request

## 📝 License

MIT License - feel free to use for personal and commercial projects

## 🙋 Support

For issues and questions:
- Open an issue on GitHub
- Check existing documentation
- Review API error messages for debugging

## 🚀 Roadmap

- [ ] Multi-user collaborations on pipelines
- [ ] Pipeline versioning and rollback
- [ ] Advanced scheduling (cron jobs)
- [ ] Workflow templates marketplace
- [ ] Performance metrics and monitoring
- [ ] Custom node SDK
- [ ] Mobile app

## 👤 Author

Built with ❤️ for AI developers

---

**Happy building! 🎉**
