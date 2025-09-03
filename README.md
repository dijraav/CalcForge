# CalcForge - The Everything Calculator Generator

A web-based AI platform where users can describe any calculator they want in natural language and instantly generate a working version, browse a community library of calculators, and engage with others.

## 🚀 Features

### V1 (Current)
- ✅ AI-powered calculator generator from natural language prompts
- ✅ Browse/search existing calculators (filters, tags, trending)
- ✅ Use calculators without logging in
- ✅ User accounts (Supabase auth)
- ✅ Save calculators to account (if logged in)
- ✅ Real-time updates to calculator data tied to user accounts
- ✅ Share calculators via link and QR code

### V1.5 (Planned)
- [ ] Ratings / likes system for calculators
- [ ] Analytics: track calculator usage frequency
- [ ] Threaded comments under each calculator (Reddit-style)

## 🛠️ Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | Next.js 15 + TypeScript + Tailwind |
| Backend     | Supabase (Auth + Database + RT)     |
| AI/LLM      | Groq API (Llama 3.1) - FREE        |
| Hosting     | Vercel                              |
| Sharing     | QR codes with custom URLs           |

## 🏃‍♂️ Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account
- Groq API key (FREE)

### Setup

1. **Clone and install dependencies:**
   ```bash
   git clone <repo-url>
   cd masterpromptwithclaudecode
   npm install
   ```

2. **Environment Variables:**
   Copy `.env.local` and fill in your credentials:
   ```bash
   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

   # Groq API (FREE!)
   GROQ_API_KEY=gsk_your-groq-api-key
   ```

3. **Set up Supabase Database:**
   - Create a new Supabase project
   - Run the SQL script in `src/lib/database.sql` in your Supabase SQL editor
   - Enable authentication providers (Google, GitHub, etc.) in Supabase Auth settings

4. **Run the development server:**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📊 Database Schema

### Tables
- **users**: Extended user profiles linked to Supabase auth
- **calculators**: All calculator definitions with AI-generated logic
- **saved_calculators**: User's saved calculators with input values

### Key Features
- Row Level Security (RLS) enabled
- Real-time subscriptions for live updates
- Automatic user profile creation on signup

## 🤖 AI Calculator Generation

The AI system uses Groq's fast Llama 3.1 model to:
1. Parse natural language calculator descriptions
2. Generate appropriate input/output fields
3. Create JavaScript calculation logic
4. Add relevant tags for categorization

### Example Prompts
- "BMI calculator with height and weight inputs"
- "Compound interest calculator for investments"
- "Tip calculator with bill splitting"
- "Mortgage payment calculator with PMI"

## 🚀 Deployment

### Vercel (Recommended)
1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Environment Variables for Production
Make sure to set all environment variables in your deployment platform.

## 🎨 Design Philosophy

- **Minimal & Clean**: Notion-like spacious layout
- **User-First**: Works without login, enhanced with account
- **Community-Driven**: Reddit-style interaction (V1.5)
- **Mobile-Friendly**: Responsive design

## 🔮 Future Features

- Fork/remix calculators (GitHub-style)
- Creator profiles + following system
- Monetization for premium calculators
- Mobile app
- AI auto-tagging and recommendations
- Trending dashboards

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Groq for fast, free AI inference
- Supabase for backend infrastructure
- Vercel for hosting
- Tailwind CSS for styling
