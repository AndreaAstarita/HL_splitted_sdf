/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 * @NModuleScope SameAccount
 */
define(['N/search', 'N/record', 'N/log'], function(search, record, log) {
    
    function execute(context) {
        try {
            // Cerca tutti i record customrecord_hl_list_driver_allocation_r con allocation_closed_period = false
            var driverAllocationSearch = search.create({
                type: 'customrecord_hl_list_driver_allocation_r',
                filters: [
                    ['custrecord_hd_allocation_closed_period', 'is', false]
                ],
                columns: [
                    'custrecord_hl_rule_is_rev_month',
                    'custrecord_hd_subsidiary_filter_costs',
                    'custrecordhd_driver_department_filter',
                    'custrecord_hd_start_date_driver_rev',
                    'custrecord_hd_end_date_alloc_rev',
                    'custrecord_hd_all_subsidiary_driver',
                    'custrecord_hd_all_department_driver'
                ]
            });
            
            var searchResults = driverAllocationSearch.run().getRange({
                start: 0,
                end: 1000
            });
            
            log.debug('Processing Records', 'Found ' + searchResults.length + ' records to process');
            
            // Processa ogni record
            searchResults.forEach(function(result) {
                processDriverAllocationRecord(result);
            });
            
        } catch (e) {
            log.error('Error in execute function', e.toString());
        }
    }
    
    function processDriverAllocationRecord(searchResult) {
        try {
            var recordId = searchResult.id;
            var ruleRevMonthId = searchResult.getValue('custrecord_hl_rule_is_rev_month');
            
            log.debug('Processing Record', 'Record ID: ' + recordId + ', Rule Rev Month ID: ' + ruleRevMonthId);
            
            // Carica i valori dal record principale
            var subsidiaryFilter = searchResult.getValue('custrecord_hd_subsidiary_filter_costs');
            var departmentFilter = searchResult.getValue('custrecordhd_driver_department_filter');
            var startDate = searchResult.getValue('custrecord_hd_start_date_driver_rev');
            var endDate = searchResult.getValue('custrecord_hd_end_date_alloc_rev');
            var allSubsidiaryFlag = searchResult.getValue('custrecord_hd_all_subsidiary_driver');
            var allDepartmentFlag = searchResult.getValue('custrecord_hd_all_department_driver');
            
            // Carica il record intercompallocationschedule
            if (!ruleRevMonthId) {
                log.error('Missing Rule Rev Month ID', 'Record ID: ' + recordId);
                return;
            }
            
            var allocationScheduleRecord = record.load({
                type: 'intercompallocationschedule',
                id: ruleRevMonthId
            });
            
            // Prima calcola i totali per entrambe le search
            var totalAmount1 = getTotalFromCustomSearch2834(subsidiaryFilter, departmentFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag);
            var totalAmount2 = getTotalFromCustomSearchRipartizioneRicavi(startDate, endDate);
            
            log.debug('Totals Calculated', 'Total Amount 1: ' + totalAmount1 + ', Total Amount 2: ' + totalAmount2);
            
            if (totalAmount1 === 0 || totalAmount2 === 0) {
                log.error('Zero Totals', 'Cannot calculate percentages with zero totals. Total1: ' + totalAmount1 + ', Total2: ' + totalAmount2);
                return;
            }
            
            // Processa ogni linea della sublist allocationdestination
            var lineCount = allocationScheduleRecord.getLineCount({
                sublistId: 'allocationdestination'
            });
            
            log.debug('Processing Sublist', 'Found ' + lineCount + ' lines in allocationdestination');
            
            for (var i = 0; i < lineCount; i++) {
                processAllocationDestinationLine(
                    allocationScheduleRecord, 
                    i, 
                    subsidiaryFilter,
                    departmentFilter,
                    startDate,
                    endDate,
                    allSubsidiaryFlag,
                    allDepartmentFlag,
                    totalAmount1,
                    totalAmount2
                );
            }
            
        } catch (e) {
            log.error('Error processing record', 'Record ID: ' + searchResult.id + ', Error: ' + e.toString());
        }
    }
    
    function processAllocationDestinationLine(allocationRecord, lineIndex, subsidiaryFilter, departmentFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag, totalAmount1, totalAmount2) {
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
            var amount1 = executeCustomSearch2834(account, subsidiaryFilter, departmentFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag);
            
            if (amount1 === null) {
                log.debug('No Results', 'customsearch2834 returned no results for line ' + lineIndex);
                return;
            }
            
            // Esegue la seconda search (customsearch_hd_ripartizione_ricavi) e ottiene l'amount
            var amount2 = executeCustomSearchRipartizioneRicavi(subsidiary, classValue, startDate, endDate);
            
            if (amount2 === null) {
                log.debug('No Results', 'customsearch_hd_ripartizione_ricavi returned no results for line ' + lineIndex);
                return;
            }
            
            // Calcola le percentuali rispetto ai totali
            var perc1 = (amount1 / totalAmount1) * 100;
            var perc2 = (amount2 / totalAmount2) * 100;
            
            // Calcola il risultato finale
            var finalResult = (perc1 * perc2) / 100;
            
            log.audit('Calculation Result', 
                'Line ' + lineIndex + 
                ' - Amount1: ' + amount1 + ' (Total1: ' + totalAmount1 + ', Perc1: ' + perc1.toFixed(2) + '%)' +
                ', Amount2: ' + amount2 + ' (Total2: ' + totalAmount2 + ', Perc2: ' + perc2.toFixed(2) + '%)' +
                ', Final Result: ' + finalResult.toFixed(4)
            );
            
        } catch (e) {
            log.error('Error processing line', 'Line ' + lineIndex + ', Error: ' + e.toString());
        }
    }
    
    function getTotalFromCustomSearch2834(subsidiaryFilter, departmentFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag) {
        try {
            var filters = [];
            
            // Filtro subsidiary
            if (allSubsidiaryFlag || !subsidiaryFilter) {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: ['@NONE@']
                }));
            } else {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [subsidiaryFilter]
                }));
            }
            
            // Filtro department
            if (allDepartmentFlag || !departmentFilter) {
                filters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: ['@NONE@']
                }));
            } else {
                filters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: [departmentFilter]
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
                id: 'customsearch2834'
            });
            
            // Aggiunge i filtri alla search esistente
            var existingFilters = customSearch.filters || [];
            customSearch.filters = existingFilters.concat(filters);
            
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
                        var value = parseFloat(result.getValue(columns[i])) || 0;
                        total += value;
                        break;
                    }
                }
                return true;
            });
            
            log.debug('getTotalFromCustomSearch2834', 'Total Amount: ' + total);
            return total;
            
        } catch (e) {
            log.error('Error in getTotalFromCustomSearch2834', e.toString());
            return 0;
        }
    }
    
    function getTotalFromCustomSearchRipartizioneRicavi(startDate, endDate) {
        try {
            var filters = [];
            
            // Filtro date (within range) se necessario
            // if (startDate && endDate) {
            //     filters.push(search.createFilter({
            //         name: 'trandate',
            //         operator: search.Operator.WITHIN,
            //         values: [startDate, endDate]
            //     }));
            // }
            
            var customSearch = search.load({
                id: 'customsearch_hd_ripartizione_ricavi'
            });
            
            // Aggiunge i filtri alla search esistente se necessario
            if (filters.length > 0) {
                var existingFilters = customSearch.filters || [];
                customSearch.filters = existingFilters.concat(filters);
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
                        var value = parseFloat(result.getValue(columns[i])) || 0;
                        total += value;
                        break;
                    }
                }
                return true;
            });
            
            log.debug('getTotalFromCustomSearchRipartizioneRicavi', 'Total Amount: ' + total);
            return total;
            
        } catch (e) {
            log.error('Error in getTotalFromCustomSearchRipartizioneRicavi', e.toString());
            return 0;
        }
    }
    
    function executeCustomSearch2834(account, subsidiaryFilter, departmentFilter, startDate, endDate, allSubsidiaryFlag, allDepartmentFlag) {
        try {
            var filters = [];
            
            // Filtro account
            if (account) {
                filters.push(search.createFilter({
                    name: 'account',
                    operator: search.Operator.ANYOF,
                    values: [account]
                }));
            }
            
            // Filtro subsidiary
            if (allSubsidiaryFlag || !subsidiaryFilter) {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: ['@NONE@']
                }));
            } else {
                filters.push(search.createFilter({
                    name: 'subsidiary',
                    operator: search.Operator.ANYOF,
                    values: [subsidiaryFilter]
                }));
            }
            
            // Filtro department
            if (allDepartmentFlag || !departmentFilter) {
                filters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: ['@NONE@']
                }));
            } else {
                filters.push(search.createFilter({
                    name: 'department',
                    operator: search.Operator.ANYOF,
                    values: [departmentFilter]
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
                id: 'customsearch2834'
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
                
                log.debug('customsearch2834 Result', 'Amount: ' + amountValue);
                return parseFloat(amountValue) || 0;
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
            // if (startDate && endDate) {
            //     filters.push(search.createFilter({
            //         name: 'trandate',
            //         operator: search.Operator.WITHIN,
            //         values: [startDate, endDate]
            //     }));
            // }
            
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
                
                log.debug('customsearch_hd_ripartizione_ricavi Result', 'Amount: ' + amountValue);
                return parseFloat(amountValue) || 0;
            }
            
            return null;
            
        } catch (e) {
            log.error('Error in customsearch_hd_ripartizione_ricavi', e.toString());
            return null;
        }
    }
    
    return {
        execute: execute
    };
});