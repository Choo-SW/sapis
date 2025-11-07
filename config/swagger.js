const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SAP JCo Bridge API',
      version: '2.1.0',
      description: `
REST API for SAP RFC (Remote Function Call) using SAP JCo (Java Connector) 3.1 and Java 21 LTS.

## Features
- 🚀 **SAP RFC Integration**: Direct connection to SAP systems
- 🔐 **Basic Authentication**: Optional API security
- 🌏 **UTF-8 Support**: Full Korean character support via Base64 encoding
- 📊 **Table Metadata**: Column information (name, type, length, description)
- ✅ **SAP-style Results**: Result codes "S" (Success) / "E" (Error)

## Authentication
This API supports HTTP Basic Authentication. Include credentials in the Authorization header:

\`\`\`
Authorization: Basic base64(username:password)
\`\`\`

Example (username: admin, password: secret):
\`\`\`
Authorization: Basic YWRtaW46c2VjcmV0
\`\`\`
      `,
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'https://api.example.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        BasicAuth: {
          type: 'http',
          scheme: 'basic',
          description: 'HTTP Basic Authentication with username and password'
        }
      },
      schemas: {
        SuccessResponse: {
          type: 'object',
          properties: {
            result: {
              type: 'string',
              enum: ['S'],
              description: 'Success indicator',
              example: 'S'
            },
            functionName: {
              type: 'string',
              description: 'SAP RFC function name',
              example: 'STFC_CONNECTION'
            },
            data: {
              type: 'object',
              description: 'Response data containing export parameters and tables',
              additionalProperties: true
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              description: 'Response timestamp',
              example: '2025-11-07T06:47:50.435Z'
            },
            connector: {
              type: 'string',
              description: 'Connector type',
              example: 'jco'
            },
            duration: {
              type: 'string',
              description: 'Execution duration (optional)',
              example: '5842ms'
            }
          },
          required: ['result', 'functionName', 'data']
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            result: {
              type: 'string',
              enum: ['E'],
              description: 'Error indicator',
              example: 'E'
            },
            functionName: {
              type: 'string',
              description: 'SAP RFC function name',
              example: 'UNKNOWN_FUNCTION'
            },
            data: {
              type: 'object',
              properties: {
                message: {
                  type: 'string',
                  description: 'Error message',
                  example: 'Function UNKNOWN_FUNCTION not found'
                },
                type: {
                  type: 'string',
                  description: 'Error type',
                  example: 'RuntimeException'
                }
              }
            }
          },
          required: ['result', 'functionName', 'data']
        },
        TableColumn: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Column name',
              example: 'FUNCNAME'
            },
            type: {
              type: 'string',
              description: 'SAP data type',
              example: 'CHAR'
            },
            length: {
              type: 'string',
              description: 'Column length',
              example: '30'
            },
            description: {
              type: 'string',
              description: 'Column description',
              example: 'Function name'
            }
          }
        },
        TableData: {
          type: 'object',
          properties: {
            columns: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/TableColumn'
              },
              description: 'Table column metadata'
            },
            rows: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: true
              },
              description: 'Table rows'
            }
          }
        },
        RFCCallRequest: {
          type: 'object',
          required: ['functionName'],
          properties: {
            functionName: {
              type: 'string',
              description: 'SAP RFC function name',
              example: 'STFC_CONNECTION'
            },
            parameters: {
              type: 'object',
              description: 'Import parameters for the RFC function',
              additionalProperties: true,
              example: {
                REQUTEXT: '한글테스트'
              }
            }
          }
        },
        StatusResponse: {
          type: 'object',
          properties: {
            result: {
              type: 'string',
              enum: ['S'],
              example: 'S'
            },
            functionName: {
              type: 'string',
              example: 'STATUS'
            },
            data: {
              type: 'object',
              properties: {
                connectorStatus: {
                  type: 'object',
                  properties: {
                    connector: {
                      type: 'string',
                      example: 'jco'
                    },
                    status: {
                      type: 'string',
                      example: 'ready'
                    },
                    manager: {
                      type: 'string',
                      example: 'SapManager'
                    }
                  }
                },
                timestamp: {
                  type: 'string',
                  format: 'date-time'
                }
              }
            }
          }
        },
        HealthResponse: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              example: 'OK'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2025-11-07T06:47:50.435Z'
            },
            version: {
              type: 'string',
              example: '2.1.0'
            }
          }
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Authentication required or invalid credentials',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              },
              example: {
                result: 'E',
                functionName: 'AUTH',
                data: {
                  message: 'Authentication required',
                  type: 'AuthenticationError'
                }
              }
            }
          }
        },
        ValidationError: {
          description: 'Invalid request parameters',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              },
              example: {
                result: 'E',
                functionName: '',
                data: {
                  message: 'functionName is required',
                  type: 'ValidationError'
                }
              }
            }
          }
        },
        ServerError: {
          description: 'Internal server error',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ErrorResponse'
              },
              example: {
                result: 'E',
                functionName: 'STFC_CONNECTION',
                data: {
                  message: 'Connection timeout',
                  type: 'Error'
                }
              }
            }
          }
        }
      }
    },
    security: [
      {
        BasicAuth: []
      }
    ],
    tags: [
      {
        name: 'RFC',
        description: 'SAP RFC function call operations'
      },
      {
        name: 'System',
        description: 'System status and health check endpoints'
      }
    ]
  },
  apis: ['./src/routes/*.js', './src/app.js']
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
