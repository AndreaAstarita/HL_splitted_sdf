/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 * @NModuleScope SameAccount
 */
define(['N/search', 'N/record', 'N/log', 'N/runtime'], function(search, record, log, runtime) {
    
    // Helper function to ensure 6 decimal precision in calculations
    function toPrecision6(value) {
        return Math.round(parseFloat(value) * 1000000) / 1000000;
    }
    
    // Helper function for addition with 6 decimal precision
    function addPrecision6(a, b) {
        return toPrecision6(toPrecision6(a) + toPrecision6(b));
    }
    
    // Helper function for multiplication with 6 decimal precision
    function multiplyPrecision6(a, b) {
        return toPrecision6(toPrecision6(a) * toPrecision6(b));
    }
    
    // Helper function for division with 6 decimal precision
    function dividePrecision6(a, b) {
        if (toPrecision6(b) === 0) return 0;
        return toPrecision6(toPrecision6(a) / toPrecision6(b));
    }
    
    function getInputData() {
        try {
            // Ottieni il parametro dello script
            var script = runtime.getCurrentScript();
            var searchId = script.getParameter({
                name: 'custscriptxxns_id_search_calc_weight'
            });
            
            if (!searchId) {
                log.error('Missing Parameter', 'Script parameter custscriptxxns_id_search_calc_weight is not set');
                throw new Error('Script parameter custscriptxxns_id_search_calc_weight is required');
            }
            
            log.debug('getInputData', 'Using search ID: ' + searchId);
            
            // Carica la search specificata nel parametro
            var driverAllocationSearch = search.load({
                id: searchId
            });
            
            log.debug('getInputData', 'Search loaded successfully');
            return driverAllocationSearch;
            
        } catch (e) {
            log.error('Error in getInputData', e.toString());
            throw e;
        }
    }
    
    function extractSearchValue(searchValue) {
        // Estrae il valore corretto da un campo di search result
        if (!searchValue) {
            return null;
        }
        if (typeof searchValue === 'object' && searchValue.value !== undefined) {
            return searchValue.value;
        }
        return searchValue;
    }
    
    function map(context) {
        try {
            var searchResult = JSON.parse(context.value);
            var recordId = searchResult.id;
            
            // Estrai correttamente i valori dalle colonne della search usando la funzione helper
            var ruleRevMonthId = extractSearchValue(searchResult.values['custrecord_hl_rule_is_rev_month']);
            
            log.debug('Map Processing', 'Record ID: ' + recordId + ', Rule Rev Month ID: ' + ruleRevMonthId);
            
            if (!ruleRevMonthId) {
                log.error('Missing Rule Rev Month ID', 'Record ID: ' + recordId);
                return;
            }
            
            // Carica i valori dal record principale usando la funzione helper
            var subsidiaryFilter = extractSearchValue(searchResult.values['custrecord_hd_subsidiary_filter_costs']);
            var departmentFilter = extractSearchValue(searchResult.values['custrecordhd_driver_department_filter']);
            var classFilter = extractSearchValue(searchResult.values['custrecord_hd_class_driver_filter']);
            var startDate = extractSearchValue(searchResult.values['custrecord_hd_start_date_driver_rev']);
            var endDate = extractSearchValue(searchResult.values['custrecord_hd_end_date_alloc_rev']);
            var allSubsidiaryFlag = extractSearchValue(searchResult.values['custrecord_hd_all_subsidiary_driver']);
            var allDepartmentFlag = extractSearchValue(searchResult.values['custrecord_hd_all_department_driver']);
            var allClassFlag = extractSearchValue(searchResult.values['custrecord_hd_class_all_driver']);
            
            // Verifica se customsearch2834 ha risultati con i filtri principali
            var hasCustomSearch2834Results = checkCustomSearch2834HasResults(subsidiaryFilter, departmentFilter, classFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, allClassFlag);
            
            if (!hasCustomSearch2834Results) {
                log.debug('No customsearch2834 Results', 'Record ID: ' + recordId + ' - Will set all weights to 0');
                // Emette il record con un flag per indicare che tutti i pesi devono essere 0
                context.write({
                    key: recordId,
                    value: {
                        recordId: recordId,
                        ruleRevMonthId: ruleRevMonthId,
                        setAllWeightsToZero: true
                    }
                });
                return;
            }
            
            // Calcola i totali per entrambe le search
            var totalAmount1 = getTotalFromCustomSearch2834(subsidiaryFilter, departmentFilter, classFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, allClassFlag);
            var totalAmount2 = getTotalFromCustomSearchRipartizioneRicavi(startDate, endDate);
            
            // Applica precisione a 6 decimali ai totali
            totalAmount1 = toPrecision6(totalAmount1);
            totalAmount2 = toPrecision6(totalAmount2);
            
            log.debug('Totals Calculated', 'Record ID: ' + recordId + ', Total Amount 1: ' + totalAmount1.toFixed(6) + ', Total Amount 2: ' + totalAmount2.toFixed(6));
            
            // Emette il record per la fase reduce
            context.write({
                key: recordId,
                value: {
                    recordId: recordId,
                    ruleRevMonthId: ruleRevMonthId,
                    subsidiaryFilter: subsidiaryFilter,
                    departmentFilter: departmentFilter,
                    classFilter: classFilter,
                    startDate: startDate,
                    endDate: endDate,
                    allSubsidiaryFlag: allSubsidiaryFlag,
                    allDepartmentFlag: allDepartmentFlag,
                    allClassFlag: allClassFlag,
                    totalAmount1: totalAmount1,
                    totalAmount2: totalAmount2,
                    setAllWeightsToZero: false
                }
            });
            
        } catch (e) {
            log.error('Error in map', 'Context: ' + JSON.stringify(context) + ', Error: ' + e.toString());
        }
    }
    
    function reduce(context) {
    try {
        var recordData = JSON.parse(context.values[0]);
        var recordId = recordData.recordId;
        var ruleRevMonthId = recordData.ruleRevMonthId;
        
        log.debug('Reduce Processing', 'Record ID: ' + recordId);
        
        // Carica il record intercompallocationschedule
        var allocationScheduleRecord = record.load({
            type: 'intercompallocationschedule',
            id: ruleRevMonthId
        });
        
        var lineCount = allocationScheduleRecord.getLineCount({
            sublistId: 'allocationdestination'
        });
        
        log.debug('Processing Sublist', 'Record ID: ' + recordId + ', Found ' + lineCount + ' lines in allocationdestination');
        
        if (recordData.setAllWeightsToZero) {
            // Imposta tutti i pesi a 0
            for (var i = 0; i < lineCount; i++) {
                allocationScheduleRecord.setSublistValue({
                    sublistId: 'allocationdestination',
                    fieldId: 'weight',
                    line: i,
                    value: 0
                });
            }
            
            // Salva il record
            allocationScheduleRecord.save();
            log.audit('All Weights Set to Zero', 'Record ID: ' + recordId + ', Lines processed: ' + lineCount);
            return;
        }
        
        var totalAmount1 = toPrecision6(recordData.totalAmount1);
        var totalAmount2 = toPrecision6(recordData.totalAmount2);
        
        // Se uno dei due totali è zero, impostiamo tutti i pesi a 0
        if (totalAmount1 === 0 || totalAmount2 === 0) {
            log.audit('Zero Totals - Setting All Weights to Zero', 
                'Record ID: ' + recordId + 
                ', Total1: ' + totalAmount1.toFixed(6) + 
                ', Total2: ' + totalAmount2.toFixed(6));
            
            // Imposta tutti i pesi a 0
            for (var i = 0; i < lineCount; i++) {
                allocationScheduleRecord.setSublistValue({
                    sublistId: 'allocationdestination',
                    fieldId: 'weight',
                    line: i,
                    value: 0
                });
            }
            
            // Salva il record
            allocationScheduleRecord.save();
            log.audit('All Weights Set to Zero Due to Zero Totals', 'Record ID: ' + recordId + ', Lines processed: ' + lineCount);
            return;
        }
        
        var finalResults = [];
        var totalWeights = 0;
        
        // Calcola tutti i risultati finali
        for (var i = 0; i < lineCount; i++) {
            var result = processAllocationDestinationLine(
                allocationScheduleRecord, 
                i, 
                recordData.subsidiaryFilter,
                recordData.departmentFilter,
                recordData.classFilter,
                recordData.startDate,
                recordData.endDate,
                recordData.allSubsidiaryFlag,
                recordData.allDepartmentFlag,
                recordData.allClassFlag,
                totalAmount1,
                totalAmount2
            );
            
            finalResults.push(result);
            totalWeights = addPrecision6(totalWeights, result);
        }
        
        log.debug('Total Weights Before Adjustment', 'Record ID: ' + recordId + ', Total: ' + totalWeights.toFixed(6));
        
        // Gestione degli arrotondamenti per assicurare che la somma sia sempre 1
        var adjustedWeights = adjustWeightsToSumOne(finalResults);
        
        // Imposta i valori weight nelle linee della sublist
        for (var i = 0; i < lineCount; i++) {
            var weightValue = toPrecision6(adjustedWeights[i]);
            
            allocationScheduleRecord.setSublistValue({
                sublistId: 'allocationdestination',
                fieldId: 'weight',
                line: i,
                value: weightValue
            });
            
            log.debug('Weight Set', 'Record ID: ' + recordId + ', Line: ' + i + ', Weight: ' + weightValue.toFixed(6));
        }
        
        // Salva il record
        allocationScheduleRecord.save();
        
        // Verifica finale
        var finalSum = adjustedWeights.reduce(function(sum, weight) { 
            return addPrecision6(sum, weight); 
        }, 0);
        log.audit('Processing Complete', 'Record ID: ' + recordId + ', Lines processed: ' + lineCount + ', Final sum: ' + finalSum.toFixed(6));
        
    } catch (e) {
        log.error('Error in reduce', 'Key: ' + context.key + ', Error: ' + e.toString());
    }
}
    
    function summarize(summary) {
        try {
            log.audit('Script Summary', 'Input stage: ' + summary.inputSummary.dateCreated + ', seconds: ' + summary.inputSummary.seconds);
            log.audit('Script Summary', 'Map stage: ' + summary.mapSummary.dateCreated + ', seconds: ' + summary.mapSummary.seconds);
            log.audit('Script Summary', 'Reduce stage: ' + summary.reduceSummary.dateCreated + ', seconds: ' + summary.reduceSummary.seconds);
            
            if (summary.inputSummary.error) {
                log.error('Input Error', summary.inputSummary.error);
            }
            
            summary.mapSummary.errors.iterator().each(function(key, error) {
                log.error('Map Error - Key: ' + key, error);
                return true;
            });
            
            summary.reduceSummary.errors.iterator().each(function(key, error) {
                log.error('Reduce Error - Key: ' + key, error);
                return true;
            });
            
        } catch (e) {
            log.error('Error in summarize', e.toString());
        }
    }
    
    function checkCustomSearch2834HasResults(subsidiaryFilter, departmentFilter, classFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, allClassFlag) {
        try {
            var customSearch = search.load({
                id: 'customsearch2834'
            });
            
            // Ottieni i filtri esistenti dalla search
            var existingFilters = customSearch.filters || [];
            var additionalFilters = [];

            // Filtro subsidiary
            if (allSubsidiaryFlag === true || allSubsidiaryFlag === 'T') {
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (subsidiaryFilter) {
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [subsidiaryFilter]
                }));
            } else {
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }

            // Filtro department
            if (allDepartmentFlag === true || allDepartmentFlag === 'T') {
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (departmentFilter) {
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: [departmentFilter]
                }));
            } else {
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }

            // Filtro class
            if (allClassFlag === true || allClassFlag === 'T') {
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (classFilter) {
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.ANYOF,
                    values: [classFilter]
                }));
            } else {
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }

            // Filtro date
            if (startDate && endDate) {
                additionalFilters.push(search.createFilter({
                    name: 'trandate',
                    operator: search.Operator.WITHIN,
                    values: [startDate, endDate]
                }));
            }

            // Combina i filtri esistenti con quelli aggiuntivi
            customSearch.filters = existingFilters.concat(additionalFilters);
            
            log.debug("checkCustomSearch2834HasResults - customSearch.filters", customSearch.filters);

            var searchResults = customSearch.run().getRange({
                start: 0,
                end: 1
            });

            return searchResults.length > 0;

        } catch (e) {
            log.error('Error in checkCustomSearch2834HasResults', e.toString());
            return false;
        }
    }
    
    function adjustWeightsToSumOne(weights) {
        if (weights.length === 0) {
            return weights;
        }
        
        // Calcola la somma attuale con precisione a 6 decimali
        var currentSum = weights.reduce(function(sum, weight) { 
            return addPrecision6(sum, weight); 
        }, 0);
        
        if (currentSum === 0) {
            // Se tutti i pesi sono 0, ritorna array di zeri
            return weights.map(function() { return 0; });
        }
        
        // Crea una copia dei pesi originali
        var adjustedWeights = weights.slice();
        
        var targetSum = toPrecision6(1.0);
        var difference = toPrecision6(targetSum - currentSum);
        
        // Se c'è una differenza significativa, aggiustala sull'ultimo peso (diverso da zero)
        if (Math.abs(difference) > 0.000001) {
            // Trova l'ultimo peso diverso da zero
            var lastNonZeroIndex = -1;
            for (var i = adjustedWeights.length - 1; i >= 0; i--) {
                if (adjustedWeights[i] > 0) {
                    lastNonZeroIndex = i;
                    break;
                }
            }
            
            // Se abbiamo trovato un peso diverso da zero, aggiustalo
            if (lastNonZeroIndex !== -1) {
                adjustedWeights[lastNonZeroIndex] = addPrecision6(adjustedWeights[lastNonZeroIndex], difference);
                
                // Assicurati che il peso non diventi negativo
                if (adjustedWeights[lastNonZeroIndex] < 0) {
                    adjustedWeights[lastNonZeroIndex] = 0;
                }
            }
        }
        
        return adjustedWeights;
    }
    
    function processAllocationDestinationLine(allocationRecord, lineIndex, subsidiaryFilter, departmentFilter, classFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, allClassFlag, totalAmount1, totalAmount2) {
        try {
            // Prende i valori dalla linea della sublist
            var account = allocationRecord.getSublistValue({
                sublistId: 'allocationdestination',
                fieldId: 'account',
                line: lineIndex
            });
            
            var subsidiary = allocationRecord.getSublistValue({
                sublistId: 'allocationdestination',
                fieldId: 'subsidiary',
                line: lineIndex
            });
            
            var classValue = allocationRecord.getSublistValue({
                sublistId: 'allocationdestination',
                fieldId: 'class',
                line: lineIndex
            });
            
            log.debug('Processing Line', 'Line ' + lineIndex + ' - Account: ' + account + ', Subsidiary: ' + subsidiary + ', Class: ' + classValue);
            
            // Esegue la prima search (customsearch2834) e ottiene l'amount
            var amount1 = executeCustomSearch2834(account, subsidiaryFilter, departmentFilter, classFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, allClassFlag);
            
            if (amount1 === null) {
                log.debug('No Results', 'customsearch2834 returned no results for line ' + lineIndex + ' - setting amount1 to 0');
                amount1 = 0;
            }
            
            // Applica precisione a 6 decimali
            amount1 = toPrecision6(amount1);
            
            // Esegue la seconda search (customsearch_hd_ripartizione_ricavi) e ottiene l'amount
            var amount2 = executeCustomSearchRipartizioneRicavi(subsidiary, classValue, startDate, endDate);
            
            if (amount2 === null) {
                log.debug('No Results', 'customsearch_hd_ripartizione_ricavi returned no results for line ' + lineIndex + ' - setting amount2 to 0');
                amount2 = 0;
            }
            
            // Applica precisione a 6 decimali
            amount2 = toPrecision6(amount2);
            
            // Calcola le percentuali rispetto ai totali con precisione a 6 decimali
            var perc1 = dividePrecision6(amount1, totalAmount1);
            var perc2 = dividePrecision6(amount2, totalAmount2);
            
            // Calcola il risultato finale con moltiplicazione a 6 decimali
            var finalResult = multiplyPrecision6(perc1, perc2);
            
            log.audit('Calculation Result', 
                'Line ' + lineIndex + 
                ' - Amount1: ' + amount1.toFixed(6) + ' (Total1: ' + totalAmount1.toFixed(6) + ', Perc1: ' + (perc1 * 100).toFixed(4) + '%)' +
                ', Amount2: ' + amount2.toFixed(6) + ' (Total2: ' + totalAmount2.toFixed(6) + ', Perc2: ' + (perc2 * 100).toFixed(4) + '%)' +
                ', Final Result: ' + finalResult.toFixed(6)
            );
            
            return finalResult;
            
        } catch (e) {
            log.error('Error processing line', 'Line ' + lineIndex + ', Error: ' + e.toString());
            return 0;
        }
    }
    
    function getTotalFromCustomSearch2834(subsidiaryFilter, departmentFilter, classFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, allClassFlag) {
        try {
            var customSearch = search.load({
                id: 'customsearch2834'
            });
            
            // Ottieni i filtri esistenti dalla search
            var existingFilters = customSearch.filters || [];
            var additionalFilters = [];
            
            // Filtro subsidiary - gestisce tre casi: all, null, o valore specifico
            if (allSubsidiaryFlag === true || allSubsidiaryFlag === 'T') {
                // Se flag "all" è true, cerca solo record con subsidiary popolata
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (subsidiaryFilter) {
                // Se c'è un valore specifico, filtra per quel valore
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [subsidiaryFilter]
                }));
            } else {
                // Se subsidiaryFilter è null/undefined e allSubsidiaryFlag è false, filtra per subsidiary IS EMPTY
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }
            
            // Filtro department - gestisce tre casi: all, null, o valore specifico
            if (allDepartmentFlag === true || allDepartmentFlag === 'T') {
                // Se flag "all" è true, cerca solo record con department popolata
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (departmentFilter) {
                // Se c'è un valore specifico, filtra per quel valore
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: [departmentFilter]
                }));
            } else {
                // Se departmentFilter è null/undefined e allDepartmentFlag è false, filtra per department IS EMPTY
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }
            
            // Filtro class - gestisce tre casi: all, null, o valore specifico
            if (allClassFlag === true || allClassFlag === 'T') {
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (classFilter) {
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.ANYOF,
                    values: [classFilter]
                }));
            } else {
                // Se classFilter è null/undefined e allClassFlag è false, filtra per class IS EMPTY
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }
            
            // Filtro date (within range)
            if (startDate && endDate) {
                additionalFilters.push(search.createFilter({
                    name: 'trandate',
                    operator: search.Operator.WITHIN,
                    values: [startDate, endDate]
                }));
            }
            
            // Combina i filtri esistenti con quelli aggiuntivi
            customSearch.filters = existingFilters.concat(additionalFilters);
            
            var total = 0;
            var searchResults = customSearch.run();
            
            searchResults.each(function(result) {
                // Cerca la colonna con amount o simile
                var columns = customSearch.columns;
                for (var i = 0; i < columns.length; i++) {
                    var columnName = columns[i].name || '';
                    var columnLabel = columns[i].label || '';
                    
                    // Cerca colonne che potrebbero contenere l'amount
                    if (columnName.toLowerCase().indexOf('amount') !== -1 || 
                        columnLabel.toLowerCase().indexOf('amount') !== -1 ||
                        columnName.toLowerCase().indexOf('formulacurrency') !== -1) {
                        var value = toPrecision6(parseFloat(result.getValue(columns[i])) || 0);
                        total = addPrecision6(total, value);
                        break;
                    }
                }
                return true;
            });
            
            log.debug('getTotalFromCustomSearch2834', 'Total Amount: ' + total.toFixed(6));
            return total;
            
        } catch (e) {
            log.error('Error in getTotalFromCustomSearch2834', e.toString());
            return 0;
        }
    }
    
    function getTotalFromCustomSearchRipartizioneRicavi(startDate, endDate) {
        try {
            var customSearch = search.load({
                id: 'customsearch_hd_ripartizione_ricavi'
            });
            
            // Ottieni i filtri esistenti dalla search
            var existingFilters = customSearch.filters || [];
            var additionalFilters = [];
            
            // Filtro date (within range) se necessario
            if (startDate && endDate) {
                additionalFilters.push(search.createFilter({
                    name: 'trandate',
                    operator: search.Operator.WITHIN,
                    values: [startDate, endDate]
                }));
            }
            
            // Combina i filtri esistenti con quelli aggiuntivi
            if (additionalFilters.length > 0) {
                customSearch.filters = existingFilters.concat(additionalFilters);
            }
            
            var total = 0;
            var searchResults = customSearch.run();
            
            searchResults.each(function(result) {
                // Cerca la colonna con amount o simile
                var columns = customSearch.columns;
                for (var i = 0; i < columns.length; i++) {
                    var columnName = columns[i].name || '';
                    var columnLabel = columns[i].label || '';
                    
                    // Cerca colonne che potrebbero contenere l'amount
                    if (columnName.toLowerCase().indexOf('amount') !== -1 || 
                        columnLabel.toLowerCase().indexOf('amount') !== -1 ||
                        columnName.toLowerCase().indexOf('formulacurrency') !== -1) {
                        var value = toPrecision6(parseFloat(result.getValue(columns[i])) || 0);
                        total = addPrecision6(total, value);
                        break;
                    }
                }
                return true;
            });
            
            log.debug('getTotalFromCustomSearchRipartizioneRicavi', 'Total Amount: ' + total.toFixed(6));
            return total;
            
        } catch (e) {
            log.error('Error in getTotalFromCustomSearchRipartizioneRicavi', e.toString());
            return 0;
        }
    }
    
     function executeCustomSearch2834(account, subsidiaryFilter, departmentFilter, classFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, allClassFlag) {
        try {
            var customSearch = search.load({
                id: 'customsearch2834'
            });
            
            // Ottieni i filtri esistenti dalla search
            var existingFilters = customSearch.filters || [];
            var additionalFilters = [];
            
            log.debug("subsidiaryFilter", subsidiaryFilter);
            log.debug("departmentFilter", departmentFilter);
            log.debug("classFilter", classFilter);
            
            // Filtro account
            if (account) {
                additionalFilters.push(search.createFilter({
                    name: 'account',
                    operator: search.Operator.ANYOF,
                    values: [account]
                }));
            }
            
            log.debug("allSubsidiaryFlag", allSubsidiaryFlag);
            // Filtro subsidiary - gestisce tre casi: all, null, o valore specifico
            if (allSubsidiaryFlag === true || allSubsidiaryFlag === 'T') {
                // Se flag "all" è true, cerca solo record con subsidiary popolata
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (subsidiaryFilter) {
                // Se c'è un valore specifico, filtra per quel valore
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [subsidiaryFilter]
                }));
            } else {
                // Se subsidiaryFilter è null/undefined e allSubsidiaryFlag è false, filtra per subsidiary IS EMPTY
                additionalFilters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }
            
            // Filtro department - gestisce tre casi: all, null, o valore specifico
            if (allDepartmentFlag === true || allDepartmentFlag === 'T') {
                // Se flag "all" è true, cerca solo record con department popolata
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (departmentFilter) {
                // Se c'è un valore specifico, filtra per quel valore
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: [departmentFilter]
                }));
            } else {
                // Se departmentFilter è null/undefined e allDepartmentFlag è false, filtra per department IS EMPTY
                additionalFilters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }
            
            // Filtro class - gestisce tre casi: all, null, o valore specifico
            if (allClassFlag === true || allClassFlag === 'T') {
                // Se flag "all" è true, cerca solo record con class popolata
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.NONEOF,
                    values: "@NONE@"
                }));
            } else if (classFilter) {
                // Se c'è un valore specifico, filtra per quel valore
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.ANYOF,
                    values: [classFilter]
                }));
            } else {
                // Se classFilter è null/undefined e allClassFlag è false, filtra per class IS EMPTY
                additionalFilters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.ANYOF,
                    values: "@NONE@"
                }));
            }
            
            // Filtro date (within range)
            if (startDate && endDate) {
                additionalFilters.push(search.createFilter({
                    name: 'trandate',
                    operator: search.Operator.WITHIN,
                    values: [startDate, endDate]
                }));
            }
            
            // Combina i filtri esistenti con quelli aggiuntivi
            customSearch.filters = existingFilters.concat(additionalFilters);
            log.debug("additionalFilters", additionalFilters);

            var searchResults = customSearch.run().getRange({
                start: 0,
                end: 1
            });
            
            if (searchResults.length > 0) {
                // Cerca la colonna con amount
                var columns = customSearch.columns;
                var amountValue = null;
                
                for (var i = 0; i < columns.length; i++) {
                    var columnName = columns[i].name || '';
                    var columnLabel = columns[i].label || '';
                    
                    // Cerca colonne che potrebbero contenere l'amount
                    if (columnName.toLowerCase().indexOf('amount') !== -1 || 
                        columnLabel.toLowerCase().indexOf('amount') !== -1 ||
                        columnName.toLowerCase().indexOf('formulacurrency') !== -1) {
                        amountValue = searchResults[0].getValue(columns[i]);
                        break;
                    }
                }
                
                var result = toPrecision6(parseFloat(amountValue) || 0);
                log.debug('customsearch2834 Result', 'Amount: ' + result.toFixed(6));
                return result;
            }
            
            return null;
            
        } catch (e) {
            log.error('Error in customsearch2834', e.toString());
            return null;
        }
    }
    
    function executeCustomSearchRipartizioneRicavi(subsidiary, classValue, startDate, endDate) {
        try {
            var filters = [];
            
            // Filtro subsidiary
            if (subsidiary) {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [subsidiary]
                }));
            }
            
            // Filtro class
            if (classValue) {
                filters.push(search.createFilter({
                    name: 'class',
                    operator: search.Operator.ANYOF,
                    values: [classValue]
                }));
            }
            
            // Filtro date (within range)
            if (startDate && endDate) {
                filters.push(search.createFilter({
                    name: 'trandate',
                    operator: search.Operator.WITHIN,
                    values: [startDate, endDate]
                }));
            }
            
            var customSearch = search.load({
                id: 'customsearch_hd_ripartizione_ricavi'
            });
            
            // Aggiunge i filtri alla search esistente
            var existingFilters = customSearch.filters || [];
            customSearch.filters = existingFilters.concat(filters);
            
            var searchResults = customSearch.run().getRange({
                start: 0,
                end: 1
            });
            
            if (searchResults.length > 0) {
                // Cerca la colonna con amount
                var columns = customSearch.columns;
                var amountValue = null;
                
                for (var i = 0; i < columns.length; i++) {
                    var columnName = columns[i].name || '';
                    var columnLabel = columns[i].label || '';
                    
                    // Cerca colonne che potrebbero contenere l'amount
                    if (columnName.toLowerCase().indexOf('amount') !== -1 || 
                        columnLabel.toLowerCase().indexOf('amount') !== -1 ||
                        columnName.toLowerCase().indexOf('formulacurrency') !== -1) {
                        amountValue = searchResults[0].getValue(columns[i]);
                        break;
                    }
                }
                
                var result = toPrecision6(parseFloat(amountValue) || 0);
                log.debug('customsearch_hd_ripartizione_ricavi Result', 'Amount: ' + result.toFixed(6));
                return result;
            }
            
            return null;
            
        } catch (e) {
            log.error('Error in customsearch_hd_ripartizione_ricavi', e.toString());
            return null;
        }
    }
    
    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    };
});