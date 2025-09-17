/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
// 122150 fattura da testare
define(['N/file', 'N/https', 'N/encode', 'N/runtime', 'N/search', 'N/record', 'N/render', './../../MODULE/SS_MODULE_V4', './../../MODULE/MODULE_XML_PDF_CSV'],
    function (file, https, encode, runtime, search, record, render, ss_module, file_module) {
        
        function parseAttachment(xmlContent) {
            const attachmentTag = '<Attachment>';
            const closeAttachmentTag = '</Attachment>';

            const startIndex = xmlContent.indexOf(attachmentTag) + attachmentTag.length;
            const endIndex = xmlContent.indexOf(closeAttachmentTag);

            return xmlContent.substring(startIndex, endIndex).trim();
        }

        function getCustomerLanguage(recordType, recordId) {
            try {
                // Carica il record per ottenere il customer
                var transactionRecord = record.load({
                    type: recordType,
                    id: recordId
                });
                
                var customerId = transactionRecord.getValue('entity');
                
                if (customerId) {
                    // Carica il record del customer per ottenere la lingua
                    var customerRecord = record.load({
                        type: 'customer',
                        id: customerId
                    });
                    
                    var customerLanguage = customerRecord.getValue('language');
                    log.debug('Customer Language', 'Customer ID: ' + customerId + ', Language: ' + customerLanguage);
                    
                    return customerLanguage;
                }
                
                return null;
            } catch (e) {
                log.error('Error getting customer language', 'Record ID: ' + recordId + ', Error: ' + e.message);
                return null;
            }
        }

        function generatePdfFromRecord(recordType, recordId) {
            try {
                // Converte l'ID in numero se è una stringa
                var numericRecordId = parseInt(recordId, 10);
                
                // Ottiene la lingua del customer
                var customerLanguage = getCustomerLanguage(recordType, numericRecordId);
                
                var renderOptions = {
                    entityId: numericRecordId,
                    printMode: render.PrintMode.PDF
                };
                
                // Se è disponibile la lingua del customer, la imposta nelle opzioni di rendering
                if (customerLanguage) {
                    renderOptions.locale = customerLanguage;
                    log.debug('PDF Generation with Language', 'Using locale: ' + customerLanguage);
                } else {
                    log.debug('PDF Generation', 'Using default language (no customer language found)');
                }
                
                // Genera il PDF del record usando il modulo render
                var pdfRenderer = render.transaction(renderOptions);
                
                log.debug('PDF Generated Successfully', 'Invoice ID: ' + recordId + ', Content Length: ' + pdfRenderer.getContents().length);
                return pdfRenderer;
                
            } catch (e) {
                log.error('Error generating PDF from record', 'Record ID: ' + recordId + ', Error: ' + e.message + ', Stack: ' + e.stack);
                throw e;
            }
        }

        // customsearch_hl_trasmissione_invoice
        const getInputData = () => {
            // Comincio lo script con le SS di riferimento
            var scriptObj = runtime.getCurrentScript();
            log.debug('SS estrazioni Invoice: ' + scriptObj.getParameter({ name: 'custscript_ss_elettronic_invoice' }));
            var ssInvoice = scriptObj.getParameter({ name: 'custscript_ss_elettronic_invoice' });
            // Search for invoices that need to be sent to SmartPricing
            var res = ss_module.ssResults(ssInvoice, []);
            return res;
        };

        const map = (context) => {
            var invoiceId;
            try {
                var res = JSON.parse(context.value);
                log.debug({
                    title: 'key:<br>value:',
                    details: context.key + '<br>' + context.value
                });
                
                var idfile = res.find(oI => oI['label'] === "File");
                var dataInvoice = res.find(oI => oI['label'] === "Date").value;
                invoiceId = res.find(oI => oI['label'] === "Invoice id").value[0].value;
                var referenceId = res.find(oI => oI['label'] === "Reference ID").value;
                var transName = res.find(oI => oI['label'] === "Transaction").value[0].text;
                
                log.debug('Processing Invoice', 'Invoice ID: ' + invoiceId + ', Transaction: ' + transName);
                
                // Controlla il campo Ristampa Online
                var ristampaOnline = false;
                try {
                    var ristampaField = res.find(oI => oI['label'] === "Ristampa Online");
                    if (ristampaField && ristampaField.value === true) {
                        ristampaOnline = true;
                    }
                    log.debug('ristampaOnline', ristampaOnline);
                } catch (e) {
                    log.debug('Campo Ristampa Online non trovato nella search', e);
                }

                try {
                    var transType = res.find(oI => oI['label'] === "Tipologia transazione");
                    log.debug('transType', transType);
                } catch (e) {
                    log.debug('Errore in transType: <br>non esiste il campo nella SS', e);
                }
                
                log.debug('transName', transName);
                var recordType;
                if (transName.includes("Credit Memo")) {
                    recordType = "creditmemo";
                } else {
                    recordType = "invoice";
                }
                log.debug('recordType', recordType);

                var pdfFileObject;
                var fileId;

                if (ristampaOnline) {
                    // Genera PDF direttamente dalla fattura NetSuite con la lingua del customer
                    log.debug('Generazione PDF dalla fattura NetSuite con lingua customer', 'Invoice ID: ' + invoiceId);
                    
                    pdfFileObject = generatePdfFromRecord(recordType, invoiceId);
                    
                } else {
                    // Comportamento originale: estrae PDF dall'XML
                    if (!idfile || !idfile.value || !idfile.value[0] || !idfile.value[0].value) {
                        throw new Error('File ID not found in search results');
                    }
                    
                    var fileIdValue = idfile.value[0].value;
                    log.debug('idfile', fileIdValue);
                    
                    var xmlFile = file.load({
                        id: fileIdValue
                    });
                    var xmlContent = xmlFile.getContents();
                    log.debug('xmlContent length', xmlContent.length);
                    
                    // Parse the XML content to find the <Attachment> tag
                    var attachmentContent = parseAttachment(xmlContent);
                    log.debug('attachmentContent length', attachmentContent.length);
                    
                    // Crea un file temporaneo dal contenuto base64
                    pdfFileObject = file.create({
                        name: 'temp_' + invoiceId + '.pdf',
                        fileType: file.Type.PDF,
                        contents: attachmentContent,
                        encoding: file.Encoding.BASE_64
                    });
                }

                log.debug('PDF Object Created', 'Content Length: ' + (pdfFileObject ? pdfFileObject.getContents().length : 'null'));
                
                // Crea una cartella con il nome FE-"data emissione fattura", se non esiste nel file cabinet
                var subDirectory = file_module.generateFolderFromPath('/SuiteScripts/HL/Connessione_API/FATTURE_ELETTRONICHE/FE-' + dataInvoice.replaceAll('/', '-'));
                log.debug('subDirectory', subDirectory);
                
                // Save the content as a PDF file in the file cabinet
                var finalPdfFile = file.create({
                    name: invoiceId + '_' + dataInvoice.replaceAll('/', '_') + '.pdf', // Internal ID Invoice '_' data della fattura
                    fileType: file.Type.PDF,
                    contents: pdfFileObject.getContents(), // Ottieni il contenuto dal file object
                    folder: subDirectory
                });
                
                log.debug('finalPdfFile created', finalPdfFile.name);
                fileId = finalPdfFile.save();
                log.debug('PDF Saved', `File ID: ${fileId}`);

                // Load the saved file to update "Available Without Login" field
                // Settando questo flag consento a qualsiasi sistema esterno di avere accesso a questo particolare file senza loggarsi a NetSuite
                var savedPdfFile = file.load({ id: fileId });
                savedPdfFile.isOnline = true; // Set Available Without Login
                savedPdfFile.save();
                log.debug('File Updated', `Available Without Login set for File ID: ${fileId}`);

                var urlFile = savedPdfFile.url;
                log.debug('urlFile', urlFile);
                const accountId = runtime.accountId;
                log.debug('NetSuite Account ID', accountId);
                var prefixUrl = "https://" + accountId.toLowerCase().replace('_', '-') + ".app.netsuite.com";
                
                const data = {
                    id: invoiceId,
                    chargebeeId: referenceId,
                    pdfUrl: prefixUrl + urlFile
                };
                
                log.debug('API Call Data', JSON.stringify(data));
                
                // Make API call to SmartPricing
                const response = makeApiCall(data);

                context.write({
                    key: invoiceId + ':' + recordType,
                    value: response.body
                });
                
            } catch (e) {
                log.error({
                    title: 'Error in map',
                    details: 'Invoice ID: ' + (invoiceId || 'unknown') + ', Error: ' + e.message + ', Stack: ' + e.stack
                });
                
                // Se abbiamo l'invoiceId, proviamo comunque a scrivere l'errore
                if (invoiceId) {
                    context.write({
                        key: invoiceId + ':error',
                        value: JSON.stringify({
                            error: true,
                            message: e.message,
                            invoiceId: invoiceId
                        })
                    });
                }
            }
        };

        const reduce = (context) => {
            try {
                const response = JSON.parse(context.values[0]);
                const invoiceId = (context.key).split(':')[0];
                const recordType = (context.key).split(':')[1];
                
                log.debug('reduce response', response);
                log.debug('reduce invoiceId', invoiceId);
                log.debug('reduce recordType', recordType);
                
                if (recordType === 'error') {
                    // Gestisce gli errori dal map
                    log.error('Error from map phase', 'Invoice ID: ' + invoiceId + ', Error: ' + response.message);
                    
                    // Prova a determinare il tipo di record per l'aggiornamento
                    var updateRecordType = 'invoice'; // default
                    try {
                        var transactionRecord = record.load({
                            type: record.Type.TRANSACTION,
                            id: invoiceId
                        });
                        updateRecordType = transactionRecord.type;
                    } catch (e) {
                        log.debug('Could not determine record type, using default', e);
                    }
                    
                    record.submitFields({
                        type: updateRecordType,
                        id: invoiceId,
                        values: {
                            'custbody_hl_error_transfer_pdf': 'Error during PDF processing: ' + response.message
                        }
                    });
                    return;
                }
                
                if (!response.hasOwnProperty("error")) {
                    log.debug('Nessun errore di invio del record');
                    // Update invoice to mark as sent
                    record.submitFields({
                        type: recordType,
                        id: invoiceId,
                        values: {
                            'custbody_hl_pdf_invoice_created': true, // flag da mettere a true
                            'custbody_hl_ristampa_pdf_online': false // nuovo campo da impostare a false
                        }
                    });
                } else {
                    log.audit({
                        title: 'Invio non Riuscito:',
                        details: 'Invoice ID: ' + invoiceId + '<br>Response: ' + JSON.stringify(response)
                    });
                    record.submitFields({
                        type: recordType,
                        id: invoiceId,
                        values: {
                            'custbody_hl_error_transfer_pdf': 'Invoice ID: ' + invoiceId + '<br>Response: ' + JSON.stringify(response), // indicare l'errore di invio nell'Invoice
                        }
                    });
                }
            } catch (e) {
                log.error({
                    title: 'Error in reduce',
                    details: 'Key: ' + context.key + ', Error: ' + e.message + ', Stack: ' + e.stack
                });
            }
        };

        const summarize = (context) => {
            log.audit({
                title: 'SmartPricing Invoice Sync Summary',
                details: 'Statistics: ' + JSON.stringify(context.output) +
                    '<br>Input Summary: ' + JSON.stringify(context.inputSummary) +
                    '<br>Map Summary: ' + JSON.stringify(context.mapSummary) +
                    '<br>Reduce Summary: ' + JSON.stringify(context.reduceSummary)
            });
            
            if (context.inputSummary.error > 0) {
                log.error('Input errors detected', 'Error count: ' + context.inputSummary.error);
            }
            if (context.mapSummary.errors && context.mapSummary.errors.length > 0) {
                log.error('Map errors detected', 'Errors: ' + JSON.stringify(context.mapSummary.errors));
            }
            if (context.reduceSummary.errors && context.reduceSummary.errors.length > 0) {
                log.error('Reduce errors detected', 'Errors: ' + JSON.stringify(context.reduceSummary.errors));
            }
        };

        const makeApiCall = (invoiceData) => {
            // IN PRODUZIONE: https://gateway-api.smartpricing.it/v1/netsuite/invoice_pdf
            // IN SANDBOX: https://gateway-api-stage-v2.smartpricing.it/v1/netsuite/invoice_pdf
            const API_URL = 'https://gateway-api-stage-v2.smartpricing.it/v1/netsuite/invoice_pdf';

            // TODO: Store credentials securely and retrieve them
            const credentials = 'bmV0c3VpdGU6MDE5M2JiY2ItMTQzOC03MjIwLWI0NWMtYzVkNWI1MGQwYTJh';
            const authHeader = 'Basic ' + credentials;

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': authHeader
            };

            const payload = {
                chargebee_invoice_id: invoiceData.chargebeeId || '',
                netsuite_invoice_id: invoiceData.id || '',
                netsuite_invoice_pdf_url: invoiceData.pdfUrl || ''
            };

            try {
                log.debug('Making API Call', 'URL: ' + API_URL + ', Payload: ' + JSON.stringify(payload));
                
                const response = https.post({
                    url: API_URL,
                    headers: headers,
                    body: JSON.stringify(payload)
                });

                log.debug('API Response', 'Code: ' + response.code + ', Body: ' + response.body);
                return response;
                
            } catch (e) {
                log.error('API Call Error', 'Error: ' + e.message + ', Stack: ' + e.stack);
                throw e;
            }
        };

        return {
            getInputData: getInputData,
            map: map,
            reduce: reduce,
            summarize: summarize
        };
    });