/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/log', 'N/search', 'N/record', 'N/runtime', './../../MODULE/SS_MODULE_V4', 'N/task'],
    /**
     * @param {log} log
     */
    (log, search, record, runtime, ss_module, task) => {
        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */
        const getInputData = (inputContext) => {
            var scriptObj = runtime.getCurrentScript();
            log.debug('SS di riferimento: ' + scriptObj.getParameter({ name: 'custscript_ss_customer_riferimento' }));
            var ssRefCustomer = scriptObj.getParameter({ name: 'custscript_ss_customer_riferimento' });
            // log.debug('SS di riferimento UE: ' + scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_eu' }));
            // var ssRefUe = scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_eu' });
            // log.debug('SS di riferimento EXTRAUE: ' + scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_extraeu' }));
            // var ssRefExtraUe = scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm_extraeu' });

            var resIta = ss_module.ssResults(ssRefCustomer, []);
            // SS da utilizzare: customsearch_check_vat_inv_nc_header
            return resIta;
        };

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialized errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */
        const map = (mapContext) => {
            log.debug({
                title: 'key:<br>value:',
                details: mapContext.key + '<br>' + mapContext.value
            });
            // var scriptObj = runtime.getCurrentScript();
            // log.debug('form Invoice: ' + scriptObj.getParameter({ name: 'custscript_hl_script_form_invoice' }));
            // var formInvoice = scriptObj.getParameter({ name: 'custscript_hl_script_form_invoice' });
            // log.debug('form Credi Memo: ' + scriptObj.getParameter({ name: 'custscript_hl_script_form_cm' }));
            // var formCreditMemo = scriptObj.getParameter({ name: 'custscript_hl_script_form_cm' });
            // log.debug('valore bollo: ' + scriptObj.getParameter({ name: 'custscript_val_bollo' }));
            // var valoreBollo = scriptObj.getParameter({ name: 'custscript_val_bollo' });
            // log.debug('importo per bollo: ' + scriptObj.getParameter({ name: 'custscript_importo_per_bollo' }));
            // var importoPerBollo = scriptObj.getParameter({ name: 'custscript_importo_per_bollo' });

            var res = JSON.parse(mapContext.value);
            log.debug('res', res.find(oI => oI['label'] === 'INTERNAL ID'));
            var recId = res.find(oI => oI['label'] === 'INTERNAL ID').value[0].value;
            try {
                var rec = record.load({
                    type: 'customer',
                    id: recId,
                    isDynamic: true
                });
                log.debug('rec', rec);
                log.debug('rec.getValue({ fieldId: \'language\' })', rec.getValue({
                    fieldId: 'language'
                }));
                log.debug('valore SS New Language', res.find(oI => oI['label'] === 'New Language').value);

                // Condizione sulla lingua:
                if(res.find(oI => oI['label'] === 'New Language').value !== res.find(oI => oI['label'] === 'Language').value[0].value){
                    rec.setValue({
                        fieldId: 'language',
                        value: res.find(oI => oI['label'] === 'New Language').value
                    })
                }
                log.debug('Payment Method ID:', res.find(oI => oI['label'] === 'Payment Method ID'));
                // Condizione sul Payment Method:
                if(res.find(oI => oI['label'] === 'Payment Method ID') && res.find(oI => oI['label'] === 'Payment Method ID').value !== ''){
                    log.debug('Payment Method ID: non nullo')
                    rec.setValue({
                        fieldId: 'custentity_nexil_payment_method',
                        value: res.find(oI => oI['label'] === 'Payment Method ID').value
                    })
                }
                // ---------- Aggiungo modifica sulla PIVA: label NO VIES ------------ //
                log.debug('PIVA:', res.find(oI => oI['label'] === 'NO VIES'));
                // Se la piva è popolata la aggiungo al campo vatregnum
                if(res.find(oI => oI['label'] === 'NO VIES') && res.find(oI => oI['label'] === 'NO VIES').value === 'CF'){
                    log.debug('NO VIES: CF')
                    rec.setValue({
                        fieldId: 'custentity_nexil_fiscal_code',
                        value: rec.getValue({fieldId: 'custentity_hl_tax_reg_number_no_vies'})                    
                    });
                }else if(res.find(oI => oI['label'] === 'NO VIES') && res.find(oI => oI['label'] === 'NO VIES').value === 'PIVA'){
                    log.debug('NO VIES: PIVA')
                    rec.setValue({
                        fieldId: 'vatregnumber',
                        value: rec.getValue({fieldId: 'custentity_hl_tax_reg_number_no_vies'})                    
                    });
                }else if(res.find(oI => oI['label'] === 'NO VIES') && res.find(oI => oI['label'] === 'NO VIES').value === ''){
                    log.debug('NO VIES: nullo ==> nessuna azione')
                }
                //------------------------- Fine aggiunta ---------------------------- //

                 // ---------- Aggiungo modifica sul campo formula text "Action" ------------ //
                 log.debug('Action:', res.find(oI => oI['label'] === 'Action'));
                 // Se la piva è popolata la aggiungo al campo vatregnum
                 if(res.find(oI => oI['label'] === 'Action') && res.find(oI => oI['label'] === 'Action').value === 'CF'){
                     log.debug('Action: CF')
                     // Se il campo è a CF:
                    //  if(rec.getValue({ fieldId: 'custentity_nexil_fiscal_code' }) === "CF"){
                         // Se il campo è popolato:
                         rec.setValue({
                             fieldId: 'custentity_nexil_fiscal_code',
                             value: null
                         })
                    //  }
                     
                 }else if(res.find(oI => oI['label'] === 'Action') && res.find(oI => oI['label'] === 'Action').value === 'PIVA'){
                     log.debug('Action: PIVA')
                     // Se il campo è a PIVA:
                    //  if(rec.getValue({ fieldId: 'vatregnumber' }) === "PIVA"){
                         // Se il campo è popolato:
                         rec.setValue({
                             fieldId: 'vatregnumber',
                             value: null
                         })
                    //  }
                 }
                 //------------------------- Fine aggiunta ---------------------------- //

                rec.save();
                log.debug('Record aggiornato con successo:', recId);
                if (!esito) {
                    var esito = 'OK';
                    var errCode = '';
                    var errDescr = '';
                    var errLineCode = '';
                }
            } catch (e) {
                var esito = 'KO';
                log.error('errore aggiornamento record:', e);
                var errCode = e.name;
                var errDescr = e.message;
                var errLineCode = e.stack[0].split('/SuiteScripts/HL/Update_campi_invoice_credit_memo/MR/')[1].replace(')', '')

            }
            // Write to context using the recId as key
            mapContext.write({
                key: recId,
                value: {
                    esito: esito,
                    errCode: errCode,
                    errDescr: errDescr,
                    errLineCode: errLineCode
                }
            });
        };

        /**
         * Defines the function that is executed when the reduce entry point is triggered. This entry point is triggered
         * automatically when the associated map stage is complete. This function is applied to each group in the provided context.
         * @param {Object} reduceContext - Data collection containing the groups to process in the reduce stage. This parameter is
         *     provided automatically based on the results of the map stage.
         * @param {Iterator} reduceContext.errors - Serialized errors that were thrown during previous attempts to execute the
         *     reduce function on the current group
         * @param {number} reduceContext.executionNo - Number of times the reduce function has been executed on the current group
         * @param {boolean} reduceContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} reduceContext.key - Key to be processed during the reduce stage
         * @param {List<String>} reduceContext.values - All values associated with a unique key that was passed to the reduce stage
         *     for processing
         * @since 2015.2
         */
        const reduce = (reduceContext) => {
            log.debug('reduceContext', reduceContext);
            log.debug('reduceContext.values', reduceContext.values);
            log.debug('reduceContext.key', reduceContext.key);
            try {
                const results = [];

                // Collect all values for this key
                reduceContext.values.forEach(valueStr => {
                    const value = JSON.parse(valueStr);
                    results.push(value);
                });

                log.debug('Processing results for key', reduceContext.key);
                log.debug('Results array', results);

                // You can process the results array here as needed
                // For example, count successes and failures
                const summary = results.reduce((acc, curr) => {
                    if (curr.esito === 'OK') {
                        acc.success++;
                    } else {
                        acc.failed++;
                        acc.errors.push({
                            recordId: reduceContext.key,
                            error: curr.errDescr
                        });
                    }
                    return acc;
                }, { success: 0, failed: 0, errors: [] });

                log.debug('Summary for key ' + reduceContext.key, summary);

                // Write the summary to be available in the summarize stage
                reduceContext.write({
                    key: reduceContext.key,
                    value: JSON.stringify(summary)
                });

            } catch (e) {
                log.error('Error in reduce stage', e);
            }
        };

        /**
         * Defines the function that is executed when the summarize entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialized keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summaryContext) => {
            let totalSuccess = 0;
            let totalFailed = 0;
            const allErrors = [];

            // Process the reduce output
            summaryContext.output.iterator().each((key, value) => {
                const summary = JSON.parse(value);
                totalSuccess += summary.success;
                totalFailed += summary.failed;
                allErrors.push(...summary.errors);
                return true;
            });

            log.audit('Map/Reduce Process Summary', {
                totalSuccess: totalSuccess,
                totalFailed: totalFailed,
                errors: allErrors
            });
            var resumeScript = {
                totalSuccess: totalSuccess,
                totalFailed: totalFailed,
                errors: allErrors
            };
            // Estraggo i parametri dello script di update da richiamare
            var scriptObj = runtime.getCurrentScript();
            log.debug('idScript: ' + scriptObj.getParameter({ name: 'custscript_script_update_inv_cm' }));
            var idScript = scriptObj.getParameter({ name: 'custscript_script_update_inv_cm' });
            log.debug('idDeployment: ' + scriptObj.getParameter({ name: 'custscript_deployment_update_inv_cm' }));
            var idDeployment = scriptObj.getParameter({ name: 'custscript_deployment_update_inv_cm' });

            if(idScript){
                var mrTask = task.create({
                    taskType: task.TaskType.MAP_REDUCE,
                    scriptId: idScript,
                    deploymentId: idDeployment
                });
    
                // Submit the map/reduce task
                var mrTaskId = mrTask.submit();
    
                log.debug({
                    title: 'mrTaskId: ',
                    details: mrTaskId
                });
            }else{
                log.audit('SCRIPT ID NON SETTATO:','non è stato settato il parametro Script ID e pertanto non viene richiamato alcuno script alla fine dello step Summarize.');
            }
        };

        return {
            getInputData,
            map,
            reduce,
            summarize
        };
    });
