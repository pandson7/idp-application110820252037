const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { TextractClient, DetectDocumentTextCommand, AnalyzeDocumentCommand } = require('@aws-sdk/client-textract');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, UpdateCommand, GetCommand } = require('@aws-sdk/lib-dynamodb');

const s3Client = new S3Client({});
const textractClient = new TextractClient({});
const bedrockClient = new BedrockRuntimeClient({});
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

    const { documentId } = JSON.parse(event.body);
    
    if (!documentId) {
      return {
        statusCode: 400,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS'
        },
        body: JSON.stringify({ error: 'Document ID is required' })
      };
    }

    // Get document info from DynamoDB
    const getCommand = new GetCommand({
      TableName: TABLE_NAME,
      Key: { documentId }
    });
    
    const result = await docClient.send(getCommand);
    if (!result.Item) {
      return {
        statusCode: 404,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS'
        },
        body: JSON.stringify({ error: 'Document not found' })
      };
    }

    const document = result.Item;
    
    // Update status to PROCESSING
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET #status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': 'PROCESSING' }
    }));

    // Step 1: OCR Extraction
    const ocrResults = await performOCR(document.s3Key, document.fileType);
    
    // Step 2: Classification
    const classification = await classifyDocument(ocrResults.rawText);
    
    // Step 3: Summarization
    const summary = await summarizeDocument(ocrResults.rawText);

    // Update DynamoDB with all results
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET ocrResults = :ocr, classification = :class, summary = :summary, #status = :status, processingTimestamp = :timestamp',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':ocr': ocrResults,
        ':class': classification,
        ':summary': summary,
        ':status': 'COMPLETED',
        ':timestamp': new Date().toISOString()
      }
    }));

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({
        documentId,
        status: 'COMPLETED',
        message: 'Processing completed successfully'
      })
    };

  } catch (error) {
    console.error('Processing error:', error);
    
    // Update status to FAILED if we have documentId
    const body = event.body ? JSON.parse(event.body) : {};
    if (body.documentId) {
      try {
        await docClient.send(new UpdateCommand({
          TableName: TABLE_NAME,
          Key: { documentId: body.documentId },
          UpdateExpression: 'SET #status = :status, errorMessage = :error',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':status': 'FAILED',
            ':error': error.message
          }
        }));
      } catch (updateError) {
        console.error('Failed to update error status:', updateError);
      }
    }

    return {
      statusCode: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: JSON.stringify({ error: 'Processing failed' })
    };
  }
};

async function performOCR(s3Key, fileType) {
  try {
    const s3Object = {
      S3Object: {
        Bucket: BUCKET_NAME,
        Name: s3Key
      }
    };

    let textractCommand;
    if (fileType === 'application/pdf') {
      // For PDFs, use AnalyzeDocument to get key-value pairs
      textractCommand = new AnalyzeDocumentCommand({
        Document: s3Object,
        FeatureTypes: ['FORMS', 'TABLES']
      });
    } else {
      // For images, use DetectDocumentText
      textractCommand = new DetectDocumentTextCommand({
        Document: s3Object
      });
    }

    const response = await textractClient.send(textractCommand);
    
    let rawText = '';
    let keyValuePairs = {};

    if (response.Blocks) {
      // Extract raw text
      const textBlocks = response.Blocks.filter(block => block.BlockType === 'LINE');
      rawText = textBlocks.map(block => block.Text).join('\n');

      // Extract key-value pairs if available
      if (fileType === 'application/pdf') {
        const keyBlocks = response.Blocks.filter(block => block.BlockType === 'KEY_VALUE_SET' && block.EntityTypes?.includes('KEY'));
        
        for (const keyBlock of keyBlocks) {
          if (keyBlock.Relationships) {
            const valueRelation = keyBlock.Relationships.find(rel => rel.Type === 'VALUE');
            if (valueRelation) {
              const keyText = extractTextFromBlock(keyBlock, response.Blocks);
              const valueText = extractValueText(valueRelation.Ids, response.Blocks);
              if (keyText && valueText) {
                keyValuePairs[keyText] = valueText;
              }
            }
          }
        }
      }
    }

    return {
      rawText,
      keyValuePairs
    };
  } catch (error) {
    console.error('OCR error:', error);
    throw new Error('OCR processing failed');
  }
}

function extractTextFromBlock(block, allBlocks) {
  if (!block.Relationships) return '';
  
  const childRelation = block.Relationships.find(rel => rel.Type === 'CHILD');
  if (!childRelation) return '';
  
  return childRelation.Ids
    .map(id => allBlocks.find(b => b.Id === id))
    .filter(b => b && b.BlockType === 'WORD')
    .map(b => b.Text)
    .join(' ');
}

function extractValueText(valueIds, allBlocks) {
  return valueIds
    .map(id => allBlocks.find(b => b.Id === id))
    .filter(b => b && b.BlockType === 'KEY_VALUE_SET' && b.EntityTypes?.includes('VALUE'))
    .map(valueBlock => extractTextFromBlock(valueBlock, allBlocks))
    .join(' ');
}

async function classifyDocument(text) {
  try {
    const prompt = `Classify the following document text into one of these categories:
1. Dietary Supplement
2. Stationery  
3. Kitchen Supplies
4. Medicine
5. Driver License
6. Invoice
7. W2
8. Other

Document text:
${text}

Respond with only the category name and confidence percentage in this format:
Category: [category name]
Confidence: [percentage]`;

    const command = new InvokeModelCommand({
      modelId: 'global.anthropic.claude-sonnet-4-20250514-v1:0',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 100,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    const response = await bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    const content = responseBody.content[0].text;

    // Parse response
    const categoryMatch = content.match(/Category:\s*(.+)/i);
    const confidenceMatch = content.match(/Confidence:\s*(\d+)/i);

    const category = categoryMatch ? categoryMatch[1].trim() : 'Other';
    const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : 50;

    return { category, confidence };
  } catch (error) {
    console.error('Classification error:', error);
    return { category: 'Other', confidence: 0 };
  }
}

async function summarizeDocument(text) {
  try {
    const prompt = `Provide a concise 2-3 sentence summary of the following document, focusing on its key purpose and important information:

${text}

Summary:`;

    const command = new InvokeModelCommand({
      modelId: 'global.anthropic.claude-sonnet-4-20250514-v1:0',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 200,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    const response = await bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    return responseBody.content[0].text.trim();
  } catch (error) {
    console.error('Summarization error:', error);
    return 'Summary generation failed.';
  }
}
