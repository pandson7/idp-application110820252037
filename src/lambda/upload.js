const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

const s3Client = new S3Client({});
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

const BUCKET_NAME = process.env.BUCKET_NAME;
const TABLE_NAME = process.env.TABLE_NAME;

exports.handler = async (event) => {
  try {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
      return {
        statusCode: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS'
        },
        body: ''
      };
    }

    const contentType = event.headers['content-type'] || event.headers['Content-Type'];
    
    if (!contentType || !contentType.includes('multipart/form-data')) {
      return {
        statusCode: 400,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS'
        },
        body: JSON.stringify({ error: 'Content-Type must be multipart/form-data' })
      };
    }

    // Parse multipart form data manually for simple case
    const body = event.isBase64Encoded ? Buffer.from(event.body, 'base64') : Buffer.from(event.body);
    const boundary = contentType.split('boundary=')[1];
    
    if (!boundary) {
      return {
        statusCode: 400,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS'
        },
        body: JSON.stringify({ error: 'No boundary found in multipart data' })
      };
    }

    // Simple multipart parsing
    const parts = body.toString('binary').split('--' + boundary);
    let fileData = null;
    let fileName = '';
    let contentTypeFile = '';

    for (const part of parts) {
      if (part.includes('Content-Disposition: form-data; name="file"')) {
        const lines = part.split('\r\n');
        let dataStartIndex = -1;
        
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes('filename=')) {
            fileName = lines[i].match(/filename="([^"]+)"/)?.[1] || 'unknown';
          }
          if (lines[i].includes('Content-Type:')) {
            contentTypeFile = lines[i].split('Content-Type: ')[1];
          }
          if (lines[i] === '' && dataStartIndex === -1) {
            dataStartIndex = i + 1;
            break;
          }
        }
        
        if (dataStartIndex !== -1) {
          const fileContent = lines.slice(dataStartIndex, -1).join('\r\n');
          fileData = Buffer.from(fileContent, 'binary');
        }
        break;
      }
    }

    if (!fileData || !fileName) {
      return {
        statusCode: 400,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS'
        },
        body: JSON.stringify({ error: 'No file found in request' })
      };
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(contentTypeFile)) {
      return {
        statusCode: 400,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS'
        },
        body: JSON.stringify({ error: 'Unsupported file type. Only JPEG, PNG, and PDF are allowed.' })
      };
    }

    const documentId = uuidv4();
    const fileExtension = fileName.split('.').pop();
    const s3Key = `documents/${documentId}.${fileExtension}`;

    // Upload to S3
    const uploadCommand = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: s3Key,
      Body: fileData,
      ContentType: contentTypeFile
    });

    await s3Client.send(uploadCommand);

    // Create DynamoDB record
    const putCommand = new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        documentId,
        fileName,
        fileType: contentTypeFile,
        s3Key,
        uploadTimestamp: new Date().toISOString(),
        status: 'PENDING'
      }
    });

    await docClient.send(putCommand);

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({
        documentId,
        status: 'PENDING',
        message: 'File uploaded successfully'
      })
    };

  } catch (error) {
    console.error('Upload error:', error);
    return {
      statusCode: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};
