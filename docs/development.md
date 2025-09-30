# Development Guide

## Project Structure

```
presensi-qr-qode/
├── config/                 # Configuration files
├── controllers/            # Business logic
├── docs/                   # Documentation
├── middleware/             # Express middleware
├── models/                 # Database models
├── public/                 # Frontend assets
│   ├── css/               # Stylesheets
│   ├── js/                # JavaScript files
│   └── index.html         # Main HTML file
├── routes/                # API routes
├── setup.js               # Database setup script
├── server.js              # Main server file
└── package.json           # Project dependencies
```

## Setup Development Environment

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd presensi-qr-qode
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and update the values:
   ```bash
   cp .env.example .env
   ```

4. **Setup database**
   ```bash
   npm run setup
   ```

5. **Run development server**
   ```bash
   npm run dev
   ```

## Code Structure

### Backend (Node.js/Express)

#### Main Server (`server.js`)
- Entry point for the application
- Sets up Express app and middleware
- Defines API routes
- Starts the server

#### Models (`models/`)
- Define database schema using Sequelize
- Establish relationships between tables
- Each model represents a database table

#### Controllers (`controllers/`)
- Contain business logic for each feature
- Handle requests and responses
- Interact with models to retrieve/modify data

#### Routes (`routes/`)
- Define API endpoints
- Map HTTP methods to controller functions
- Apply middleware for authentication/authorization

#### Middleware (`middleware/`)
- Custom Express middleware
- Handle authentication, logging, etc.

### Frontend (HTML/CSS/JavaScript)

#### Main Page (`public/index.html`)
- Single page application
- Contains all UI components
- Links to CSS and JavaScript files

#### Styles (`public/css/style.css`)
- Responsive design
- Component styling
- Theme variables

#### JavaScript (`public/js/app.js`)
- Handles DOM manipulation
- Makes API calls to backend
- Implements QR code scanning
- Manages state and UI updates

## Development Workflow

### Adding a New Feature

1. **Define database schema** (if needed)
   - Update models in `models/`
   - Run `npm run setup` to update database

2. **Create controller**
   - Add new file in `controllers/`
   - Implement business logic

3. **Define routes**
   - Update or create route file in `routes/`

4. **Implement frontend**
   - Add UI components in `public/index.html`
   - Add styling in `public/css/style.css`
   - Add functionality in `public/js/app.js`

### Database Changes

1. **Update models**
   - Modify files in `models/`

2. **Run setup script**
   ```bash
   npm run setup
   ```

3. **Update documentation**
   - Modify `docs/database.md`

### API Changes

1. **Update routes**
   - Modify files in `routes/`

2. **Update controllers**
   - Modify files in `controllers/`

3. **Update documentation**
   - Modify `docs/api.md`

## Testing

### Unit Tests
```bash
npm test
```

### Manual Testing
1. Start development server:
   ```bash
   npm run dev
   ```

2. Open browser and navigate to `http://localhost:3000`

3. Test all features:
   - Login with default credentials
   - Add/edit/delete students
   - Generate QR codes
   - Scan QR codes for attendance
   - Generate and export reports

## Code Standards

### JavaScript
- Use ES6+ features
- Follow Airbnb JavaScript style guide
- Use async/await for asynchronous operations
- Handle errors appropriately

### CSS
- Use BEM naming convention
- Mobile-first responsive design
- Consistent spacing and indentation

### HTML
- Semantic HTML elements
- Accessible markup
- Proper form handling

## Deployment

### Building for Production
```bash
npm start
```

### Environment Variables
Ensure all environment variables in `.env` are properly set for production.

### Database
- Backup production database before deployment
- Ensure database connection settings are correct

## Troubleshooting

### Common Issues

1. **Database connection failed**
   - Check database credentials in `.env`
   - Ensure MySQL server is running
   - Verify database exists

2. **QR Code scanner not working**
   - Ensure HTTPS is used (some browsers require HTTPS for camera access)
   - Check camera permissions in browser
   - Verify camera is not being used by another application

3. **API calls failing**
   - Check server is running
   - Verify API endpoints in `routes/`
   - Check browser console for error messages

### Debugging

1. **Enable logging**
   - Add `console.log` statements in controllers
   - Check server console for error messages

2. **Database queries**
   - Use database client to run queries directly
   - Check table structures and data

3. **Frontend issues**
   - Use browser developer tools
   - Check Network tab for API call responses
   - Check Console tab for JavaScript errors

## Contributing

1. Fork the repository
2. Create a feature branch:
   ```bash
   git checkout -b feature/new-feature
   ```

3. Make changes and commit:
   ```bash
   git commit -am "Add new feature"
   ```

4. Push to the branch:
   ```bash
   git push origin feature/new-feature
   ```

5. Create a Pull Request

### Pull Request Guidelines

- Ensure code follows project standards
- Include tests for new functionality
- Update documentation as needed
- Keep PRs focused on a single feature/bug fix