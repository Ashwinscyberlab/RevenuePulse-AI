RevenuePulse AI
AI-powered business management and analytics for small and medium-sized businesses.

RevenuePulse AI brings customer management, enquiries, inventory, orders, billing, payments and business analytics into a single multi-tenant web application. It helps business owners manage daily operations and make better-informed decisions with AI-assisted insights.
Live demo
🚀 View Live Application
https://revenue-pulse-ai-fnr7.vercel.app/dashboard
<img width="1357" height="627" alt="image" src="https://github.com/user-attachments/assets/b0899908-8d18-433c-a5bb-89046f4ce4eb" />

<img width="1132" height="502" alt="image" src="https://github.com/user-attachments/assets/eaf9455b-054b-474a-b53c-1812a51a037b" />

<img width="1118" height="455" alt="image" src="https://github.com/user-attachments/assets/dd5b6d64-ca9f-4f33-9c92-4632ab9ddd6f" />


<img width="1114" height="396" alt="image" src="https://github.com/user-attachments/assets/f094146a-1338-42e0-8df7-8781ae9a014a" />

<img width="436" height="527" alt="image" src="https://github.com/user-attachments/assets/bdf02375-271a-4744-bdcb-096481c3466e" />

<img width="1117" height="452" alt="image" src="https://github.com/user-attachments/assets/ac719539-1f6c-402d-adde-e8bbbecd8b22" />

Key Features
- Business dashboard: Track revenue, orders, customers, pending payments and low-stock products using visual analytics.
- Customer management: Create and manage customer profiles and contact information.
- Enquiry management: Record customer enquiries, prioritize requests and track follow-ups.
- Inventory management: Maintain product catalogs, SKUs, stock levels and low-stock alerts.
- Order management: Create orders and track their status alongside inventory.
- Invoicing and billing: Generate invoices, track payments and support GST-based billing and PDF invoices.
- AI business assistant: Use OpenRouter-powered AI for business queries, customer reply suggestions and inventory insights.
- Multi-tenant workspaces: Organize business records by workspace and manage team access.
- Authentication: Supabase-based authentication and protected business APIs.
Technology Stack
Layer	Technologies
Frontend	Next.js, React, TypeScript, Tailwind CSS, shadcn/ui
Charts	Recharts
Backend	Node.js, Express.js, TypeScript
Validation	Zod
Database	PostgreSQL (Supabase)
Authentication	Supabase Auth
AI integration	OpenRouter
PDF generation	PDFKit
Deployment	Vercel (frontend and backend), Supabase
Version control	Git, GitHub
System Architecture
<img width="988" height="884" alt="image" src="https://github.com/user-attachments/assets/83ed734f-e78e-43f9-b888-dfdfc25585d8" />

The frontend and backend are deployed as separate Vercel projects. The backend handles authentication, business logic, database access and AI requests.
Business Workflow
<img width="2864" height="152" alt="image" src="https://github.com/user-attachments/assets/f2f0e9a7-f5fe-4bf3-9091-65388c42c04e" />

Project Structure
RevenuePulse-AI/
├── frontend/              # Next.js application
│   ├── src/
│   └── .env.example
├── backend/               # Express REST API
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   └── modules/
│   └── .env.example
├── supabase/
│   └── schema.sql         # Database schema
├── screenshots/           # Add application screenshots here
└── README.md
Getting Started
Prerequisites
- Node.js and npm
- Git
- Supabase project
- OpenRouter API key for AI features
1. Clone the repository
git clone https://github.com/Ashwinscyberlab/RevenuePulse-AI.git
cd RevenuePulse-AI
2. Configure Supabase
Create a Supabase project, open the SQL Editor and apply the schema in supabase/schema.sql to a fresh development database. Configure authentication and create a test account for your own workspace.
3. Configure and start the backend
cd backend
npm install
Copy backend/.env.example to backend/.env and fill in the required settings using your own credentials. These may include the Supabase URL, server-side service key, anon key and OpenRouter API key. Use the variable names in the current template.
npm run dev
4. Configure and start the frontend
Open another terminal from the repository root.
cd frontend
npm install
Copy frontend/.env.example to frontend/.env.local and configure the API URL and any required public Supabase settings. Match the API URL format in the template.
npm run dev
Open http://localhost:3000 (or the URL printed in the terminal).
Environment and Security
- Keep actual environment files, private keys and credentials out of version control.
- Store backend secrets in the backend environment only.
- Configure Vercel production environment variables separately for each project.
- Restrict CORS to trusted frontend origins.
- Use authenticated, business-scoped requests and Supabase Row Level Security (RLS).
- Disable mock authentication and database fallbacks in production.
- Use synthetic data for public screenshots and demonstrations.
    Deployment
1. Import the GitHub repository into Vercel twice.
2. Configure the backend project with the backend root directory and Express preset.
3. Configure the frontend project with the frontend root directory and Next.js preset.
4. Set the backend's required secrets and the frontend's production API URL.
5. Configure CORS and Supabase authentication URLs for the production frontend.
6. Deploy and verify authentication, workspace isolation and business workflows.

   Future Enhancements
- WhatsApp Business integration
- Automated customer notifications
- Supplier management
- Advanced sales and demand forecasting
- Enhanced mobile experience



GitHub
If you find this project useful, consider giving the repository a star
