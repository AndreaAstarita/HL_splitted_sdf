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

        function generatePdfFromRecord(recordType, recordId) {
            try {
                // Converte l'ID in numero se è una stringa
                var numericRecordId = parseInt(recordId, 10);
                
                // Genera il PDF del record usando il modulo render
                var pdfRenderer = render.transaction({
                    entityId: numericRecordId,
                    printMode: render.PrintMode.PDF
                });

                return pdfRenderer;
            } catch (e) {
                log.error('Error generating PDF from record', 'Record ID: ' + recordId + ', Error: ' + e.message);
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
            var res = ss_module.ssResults(ssInvoice, [])
            return res;
        };

        const map = (context) => {
            try {
                var res = JSON.parse(context.value);
                log.debug({
                    title: 'key:<br>value:',
                    details: context.key + '<br>' + context.value
                });
                var idfile = res.find(oI => oI['label'] === "File").value[0].value;
                var dataInvoice = res.find(oI => oI['label'] === "Date").value;
                var invoiceId = res.find(oI => oI['label'] === "Invoice id").value[0].value;
                var referenceId = res.find(oI => oI['label'] === "Reference ID").value;
                var transName = res.find(oI => oI['label'] === "Transaction").value[0].text;
                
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

                try{
                    var transType = res.find(oI => oI['label'] === "Tipologia transazione");
                    log.debug('transType', transType);
                }catch(e){
                    log.debug('Errore in transType: <br>non esiste il campo nella SS', e);
                }
                
                log.debug('transName', transName);
                if(transName.includes("Credit Memo")){
                    var recordType = "creditmemo";
                }else{
                    var recordType = "invoice";
                }
                log.debug('recordType', recordType);

                var binaryContent;
                var fileId;

                if (ristampaOnline) {
                    // Genera PDF direttamente dalla fattura NetSuite
                    log.debug('Generazione PDF dalla fattura NetSuite', 'Invoice ID: ' + invoiceId);
                    
                    var pdfFile = generatePdfFromRecord(recordType, invoiceId);
                    
                    // Il contenuto del PDF è già in formato binario, convertiamo in base64
                    binaryContent = encode.convert({
                        string: pdfFile,
                        inputEncoding: encode.Encoding.UTF_8,
                        outputEncoding: encode.Encoding.BASE_64
                    });

                } else {
                    // Comportamento originale: estrae PDF dall'XML
                    log.debug('idfile', idfile);
                    var xmlFile = file.load({
                        id: idfile
                    });
                    var xmlContent = xmlFile.getContents();
                    log.debug('xmlContent', xmlContent);
                    // Parse the XML content to find the <Attachment> tag
                    var attachmentContent = parseAttachment(xmlContent);
                    log.debug('attachmentContent', attachmentContent);
                    // Decode base64 to get the binary content of the PDF
                    binaryContent = encode.convert({
                        string: attachmentContent,
                        inputEncoding: encode.Encoding.BASE_64,
                        outputEncoding: encode.Encoding.BASE_64 // Keep as base64 for binary file saving
                    });
                }

                log.debug('binaryContent', binaryContent);
                
                // crea una cartella con il nome FE-"data emissione fattura", se non esiste nel file cabinet
                // file_module.findFolder(folderName, folderParentName)
                // file_module.createFolder(nameFolder, folderParentId)
                // Effettua già il controllo della directory in automatico e la crea se non esiste.
                var subDirectory = file_module.generateFolderFromPath('/SuiteScripts/HL/Connessione_API/FATTURE_ELETTRONICHE/FE-' + dataInvoice.replaceAll('/', '-'));
                log.debug('subDirectory', subDirectory);
                
                // Save the content as a PDF file in the file cabinet
                var pdfFile = file.create({
                    name: invoiceId + '_' + dataInvoice.replaceAll('/', '_') + '.pdf', // Internal ID Invoice '_' data della fattura
                    fileType: file.Type.PDF,
                    contents: binaryContent,
                    encoding: file.Encoding.BASE_64, // Specify base64 encoding for binary file
                    folder: subDirectory
                });
                log.debug('pdfFile', pdfFile);
                fileId = pdfFile.save();
                log.debug('PDF Saved', `File ID: ${fileId}`);

                // Load the saved file to update "Available Without Login" field
                // Settando questo flag consento a qualsiasi sistema esterno di avere accesso a questo particolare file senzaloggarsi a NetSuite
                var savedPdfFile = file.load({ id: fileId });
                savedPdfFile.isOnline = true; // Set Available Without Login
                savedPdfFile.save();
                log.debug('File Updated', `Available Without Login set for File ID: ${fileId}`);

                var urlFile = savedPdfFile.url;
                log.debug('urlFile', urlFile);
                const accountId = runtime.accountId;
                log.debug('NetSuite Account ID', accountId);
                var prefixUrl = "https://"+accountId.toLowerCase().replace('_','-')+".app.netsuite.com";
                const data = {
                    id: invoiceId,
                    chargebeeId: referenceId,
                    pdfUrl: prefixUrl+urlFile
                };
                // https://9619688-sb1.app.netsuite.com/    
                // Make API call to SmartPricing
                const response = makeApiCall(data);

                context.write({
                    key: invoiceId+':'+recordType,
                    value: response.body
                });
            } catch (e) {
                log.error({
                    title: 'Error in map',
                    details: 'Invoice ID: ' + invoiceId + ', Error: ' + e.message
                });
            }
        };

        const reduce = (context) => {
            try {
                const response = JSON.parse(context.values[0]);
                const invoiceId = (context.key).split(':')[0];
                log.debug('response', response);
                log.debug('invoiceId', invoiceId);
                const recordType = (context.key).split(':')[1];
                log.debug('recordType reduce', recordType);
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
                    // custbody_hl_error_transfer_pdf
                }
            } catch (e) {
                log.error({
                    title: 'Error in reduce',
                    details: 'Invoice ID: ' + context.key + ', Error: ' + e.message
                });
            }
        };

        const summarize = (context) => {
            log.audit({
                title: 'SmartPricing Invoice Sync Summary',
                details: 'Statistics: ' + context +
                    '<br>, With errors: ' + context.inputSummary.error
            });
        };

        const makeApiCall = (invoiceData) => {
            //         curl --request POST \
            //   --url https://gateway-api-stage-v2.smartpricing.it/v1/netsuite/invoice_pdf \
            //   --header 'Authorization: Basic bmV0c3VpdGU6MDE5M2JiY2ItMTQzOC03MjIwLWI0NWMtYzVkNWI1MGQwYTJh' \
            //   --header 'content-type: application/json' \
            //   --data '{
            //   "chargebee_invoice_id": "<id invoice on chargebee>",
            //   "netsuite_invoice_id": "<id invoice on netsuite>",
            //   "netsuite_invoice_pdf_url": "https://9619688-sb1.app.netsuite.com/core/media/media.nl?id=32653&c=9619688_SB1&h=ydH2Z95RzyGnhGpyq_4XbGuqQOqwR6exJNpoHI7VvoJBR4oB&_xt=.pdf"
            // }'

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
                const response = https.post({
                    url: API_URL,
                    headers: headers,
                    body: JSON.stringify(payload)
                });

                return response;
            } catch (e) {
                log.error('API Call Error', e);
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