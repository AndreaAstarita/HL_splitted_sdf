/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/log', 'N/https', 'N/runtime', './../../MODULE/SS_MODULE_V4'/*, './../../../LIBRARIES/viesapi-javascript-client-1.2.6/lib/viesapiclient'*/],
    /**
     * @param {log} log
     */
    (log, https, runtime, ss_module, /*VIESAPI*/) => {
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
            log.debug('SS di riferimento: ' + scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm' }));
            var ssRef = scriptObj.getParameter({ name: 'custscript_ss_ref_inv_cm' });
            var resSSPiva = ss_module.ssResults(ssPivaInvoiceHead, []);
            // SS da utilizzare: customsearch_check_vat_inv_nc_header
            return resSSPiva;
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
            var res = JSON.parse(mapContext.value);
            log.debug('res', res.find(oI => oI['label'] === 'INTERNAL ID'));
            var recId = res.find(oI => oI['label'] === 'INTERNAL ID').value;
            var recType = res.find(oI => oI['label'] === 'TYPE').value;
            try {
                var rec = record.load({
                    type: recType,
                    id: recId
                });

                // ottengo il document number
                var docNum = rec.getValue({ fieldId: 'tranid' });


                // Set department value
                rec.setValue({fieldId: 'department',value: 3});
                rec.setValue({fieldId: 'custbody_nexil_numb_flowref',value: 7});
                rec.setValue({fieldId: 'custbody_nexil_numb_seqref',value: 7});
                rec.setValue({fieldId: 'custbody_nexil_eleinv_doctype', value: 1});
                rec.setValue({fieldId: 'cseg_hl_plan', value: 1});
                rec.setValue({fieldId: 'cseg_hl_freq', value: 2});
                rec.setValue({fieldId: 'cseg1', value: 1});

                
                var nItems = rec.getLineCount({ sublistId: 'item' });

                // Nel caso la SS sia per linea avrò anche il campo di linea, poi vedo...
                // Set values for each sublist item
                for (var i = 0; i < nItems; i++) {
                    rec.setSublistValue({
                        sublistId: 'item',
                        fieldId: 'custcol_hl_flag_inv_cm',
                        line: i,
                        value: 'T'
                    });
                    rec.setSublistValue({
                        sublistId: 'item',
                        fieldId: 'custcol_hl_flag_inv_cm',
                        line: i,
                        value: 'T'
                    });
                }
                rec.save();
                log.debug('Record aggiornato con successo:', recId);
                var esito = 'OK';
                var err = '';
            } catch (e) {
                var esito = 'KO';
                log.error('errore aggiornamento record:', e.message);
                var err = e.message;
            }
            
            // Creo il record nel record type di errore:
            var rec = create.load({
                type: 'customrecord_logs_hl_mr_flag_inv_cm',
                isDynamic: true
            });
            // Set values for the record fields
            rec.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_recid', value: recId });
            rec.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_docnum', value: docNum });
            rec.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_esito', value: esito });
            rec.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_date', value: new Date() });
            rec.setValue({ fieldId: 'custrecord_logs_hl_mr_flag_inv_cm_err', value: err });
            rec.save();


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

        };

        return {
            getInputData,
            map,
            reduce,
            summarize
        };
    });
