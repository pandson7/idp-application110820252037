# Intelligent Document Processing (IDP) Application

A complete serverless Intelligent Document Processing application built on AWS that provides document upload, OCR extraction, classification, and summarization capabilities through a modern React web interface.

## 🚀 Features

- **Document Upload**: Support for JPEG, PNG, and PDF files with drag-and-drop interface
- **OCR Processing**: Amazon Textract integration for text and key-value extraction
- **Document Classification**: AI-powered classification into 8 categories using Amazon Bedrock Claude 4
- **Document Summarization**: Intelligent summarization with key insights extraction
- **Real-time Status**: Live processing status updates and progress tracking
- **Responsive UI**: Modern React TypeScript interface with comprehensive results display

## 🏗️ Architecture

### Backend (AWS Serverless)
- **AWS S3**: Document storage
- **AWS DynamoDB**: Results storage with auto-scaling
- **AWS Lambda**: Processing functions (Upload, Process, Results)
- **AWS API Gateway**: REST API with CORS configuration
- **AWS Textract**: OCR and text extraction
- **AWS Bedrock**: AI classification and summarization
- **AWS IAM**: Security roles and policies

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Modern UI Components** with drag-and-drop support
- **Real-time API Integration**

## 📋 Prerequisites

- AWS Account with appropriate permissions
- Node.js 18+ and npm
- AWS CLI configured
- AWS CDK CLI installed

## 🛠️ Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd idp-application110820252037
```

### 2. Deploy Backend Infrastructure
```bash
cd cdk
npm install
npm run build
cdk deploy
```

### 3. Setup Frontend Application
```bash
cd ../frontend
npm install
npm start
```

The application will be available at `http://localhost:3000`

## 🔧 Configuration

### Environment Variables
Update the API Gateway URL in the frontend configuration after CDK deployment:
```typescript
// frontend/src/App.tsx
const API_BASE_URL = 'https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com/prod';
```

### AWS Resources Created
- S3 Bucket: `idp-documents-{timestamp}`
- DynamoDB Table: `idp-results-{timestamp}`
- Lambda Functions: Upload, Process, Results
- API Gateway: REST API with CORS
- IAM Role: Custom permissions for Lambda functions

## 📖 Usage

### Document Processing Workflow

1. **Upload Document**: Drag and drop or select JPEG, PNG, or PDF files
2. **Processing Pipeline**: 
   - Document uploaded to S3
   - OCR extraction with Amazon Textract
   - AI classification using Bedrock Claude 4
   - Document summarization
   - Results stored in DynamoDB
3. **View Results**: Real-time display of processing status and comprehensive results

### Supported Document Types
- **JPEG/JPG**: Image documents, receipts, licenses
- **PNG**: Screenshots, diagrams, forms
- **PDF**: Multi-page documents, invoices, reports

### Classification Categories
- Dietary Supplement
- Stationery
- Kitchen Supplies
- Medicine
- Driver License
- Invoice
- W2
- Other

## 🧪 Testing

### Sample Documents
Test with the provided sample documents:
- `Receipt_26Aug2025_084539.pdf`
- `Invoice.png`
- `DriversLicense.jpeg`

### Test Scenarios
1. **File Upload**: Test with different file types and sizes
2. **Processing Pipeline**: Verify OCR → Classification → Summarization
3. **Results Display**: Check all processing results appear correctly
4. **Error Handling**: Test with unsupported files and edge cases

## 📁 Project Structure

```
idp-application110820252037/
├── README.md                    # This file
├── PROJECT_SUMMARY.md          # Detailed project summary
├── cdk/                        # AWS CDK infrastructure
│   ├── lib/
│   │   └── cdk-stack.ts       # CDK stack definition
│   ├── bin/
│   │   └── cdk.ts             # CDK app entry point
│   └── test/                   # CDK tests
├── frontend/                   # React application
│   ├── src/
│   │   ├── App.tsx            # Main application component
│   │   ├── App.css            # Application styles
│   │   └── index.tsx          # React entry point
│   ├── public/                # Static assets
│   └── package.json           # Frontend dependencies
├── src/
│   └── lambda/                # Lambda function source code
│       ├── upload.js          # Document upload handler
│       ├── process.js         # Document processing handler
│       └── results.js         # Results retrieval handler
├── generated-diagrams/         # Architecture diagrams
├── pricing/                   # Cost analysis
├── specs/                     # Technical specifications
└── qr-code/                   # Project QR code
```

## 🔒 Security

- **IAM Roles**: Minimal permissions principle
- **CORS Configuration**: Secure cross-origin requests
- **Input Validation**: File type and size validation
- **Error Handling**: Secure error messages without sensitive data exposure

## 💰 Cost Optimization

- **Serverless Architecture**: Pay-per-use pricing model
- **DynamoDB Auto-scaling**: Automatic capacity adjustment
- **Lambda Optimization**: Efficient memory and timeout configurations
- **S3 Lifecycle Policies**: Automated data management

## 🚨 Troubleshooting

### Common Issues

1. **CDK Deployment Fails**
   - Ensure AWS credentials are configured
   - Check IAM permissions for CDK operations
   - Verify unique resource naming

2. **Frontend API Errors**
   - Update API Gateway URL in frontend configuration
   - Check CORS configuration in API Gateway
   - Verify Lambda function permissions

3. **Processing Failures**
   - Check CloudWatch logs for Lambda functions
   - Verify Textract and Bedrock service availability
   - Ensure proper IAM permissions for AI services

### Monitoring

- **CloudWatch Logs**: Monitor Lambda function execution
- **API Gateway Metrics**: Track API usage and errors
- **DynamoDB Metrics**: Monitor table performance
- **S3 Access Logs**: Track document upload activity

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Check the troubleshooting section
- Review CloudWatch logs for detailed error information
- Consult AWS documentation for service-specific issues

## 🔄 Version History

- **v1.0.0**: Initial release with complete IDP functionality
  - Document upload and storage
  - OCR processing with Textract
  - AI classification and summarization
  - Real-time status tracking
  - Comprehensive results display

---

Built with ❤️ using AWS Serverless Technologies and React
