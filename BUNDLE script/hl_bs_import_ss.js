/**
 * @NApiVersion 2.1
 * @NScriptType BundleInstallationScript
 */
define(['N/log', 'N/search'],
    /**
 * @param{log} log
 */
    (log, search) => {
        /**
         * Defines the function that is executed before a bundle is installed for the first time in a target account.
         * @param {Object} params
         * @param {number} params.version - Version of the bundle being installed
         * @since 2016.1
         */
        const beforeInstall = (params) => {

        }

        /**
         * Defines the function that is executed after a bundle is installed for the first time in a target account.
         * @param {Object} params
         * @param {number} params.version - Version of the bundle being installed
         * @since 2016.1
         */
        const afterInstall = (params) => {

            //SS

            //TODO: inserire la creazione di tutte le ss necessarie
            var transactionSearchObj = search.create({
                type: "transaction",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["type", "anyof", "VendBill", "VendCred"],
                        "AND",
                        ["mainline", "is", "T"],
                        "AND",
                        ["taxline", "is", "F"],
                        "AND",
                        ["status", "anyof", "VendBill:A"],
                        "AND",
                        ["subsidiary", "anyof", "@ALL@"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "custbodyxxns_wth_externalid", label: "WTH - External ID " }),
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "externalid", label: "External ID" }),
                        search.createColumn({ name: "line", label: "Line ID" }),
                        search.createColumn({ name: "statusref", label: "Status" }),
                        search.createColumn({ name: "trandate", label: "Date" }),
                        search.createColumn({
                            name: "internalid",
                            join: "vendor",
                            label: "Vendor"
                        }),
                        search.createColumn({
                            name: "vatregnumber",
                            join: "vendor",
                            label: "Vendor Tax Number"
                        }),
                        search.createColumn({
                            name: "custentity_nexil_fiscal_code",
                            join: "vendor",
                            label: "Vendor Fiscal Code"
                        }),
                        search.createColumn({ name: "tranid", label: "Document Number" }),
                        search.createColumn({ name: "amount", label: "Amount Total" }),
                        search.createColumn({ name: "taxtotal", label: "Tax" }),
                        search.createColumn({ name: "currency", label: "Currency" }),
                        search.createColumn({
                            name: "internalid",
                            join: "subsidiary",
                            label: "Subsidiary"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "location",
                            label: "Location"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "department",
                            label: "Department"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "class",
                            label: "Class"
                        }),
                        search.createColumn({ name: "custbody_nexil_numb_vendorbillrefdate", label: "[NExIL] Vendor Bill Reference Date" }),
                        search.createColumn({ name: "custbody_nexil_numb_vendorbillrefnum", label: "[NExIL] Vendor Bill Reference Number" }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTCOL_NONDEDUCTIBLE_ACCOUNT",
                            label: "Expense Account :"
                        })
                    ]
            });
            // var searchResultCount = transactionSearchObj.runPaged().count;
            // log.debug("transactionSearchObj result count", searchResultCount);
            // transactionSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            transactionSearchObj.id = "customsearch_wth_integration_bills";
            transactionSearchObj.title = "[WTH] - BILL";
            transactionSearchObj.isPublic = true;
            var newSearchId = transactionSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS
            var vendorSearchObj = search.create({
                type: "vendor",
                filters:
                    [
                        ["msesubsidiary.name", "isnot", "Parent Company"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "externalid", label: "External ID" }),
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "datecreated", label: "Date Created" }),
                        search.createColumn({ name: "altname", label: "Name" }),
                        search.createColumn({ name: "companyname", label: "Company Name" }),
                        search.createColumn({ name: "vatregnumber", label: "Tax Number" }),
                        search.createColumn({ name: "custentity_nexil_fiscal_code", label: "[NExIL] Fiscal Code" }),
                        search.createColumn({
                            name: "internalid",
                            join: "mseSubsidiary",
                            label: "Subsidiary"
                        }),
                        search.createColumn({ name: "terms", label: "Terms" }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTENTITY_NEXIL_PAYMENT_METHOD",
                            label: "Payment Method"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                            label: "Default Numbering Flow"
                        }),
                        search.createColumn({ name: "address1", label: "Address 1" }),
                        search.createColumn({ name: "city", label: "City" }),
                        search.createColumn({ name: "state", label: "State/Province" }),
                        search.createColumn({ name: "countrycode", label: "Country Code" }),
                        search.createColumn({
                            name: "internalid",
                            join: "account",
                            label: "Default Payables Account"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "expAccount",
                            label: "Default Expense Account"
                        }),
                        search.createColumn({
                            name: "custrecordxxns_subsidiary_vendor",
                            join: "CUSTRECORDXXXNS_VENDORNAME",
                            label: "Subsidiary Vendor"
                        }),
                        search.createColumn({
                            name: "custrecordxxns_vendor_tax_code",
                            join: "CUSTRECORDXXXNS_VENDORNAME",
                            label: "Tax Code Vendor"
                        }),
                        search.createColumn({
                            name: "currency",
                            join: "VendorCurrencyBalance",
                            label: "Currency"
                        })
                    ]
            });
            // var searchResultCount = vendorSearchObj.runPaged().count;
            // log.debug("vendorSearchObj result count", searchResultCount);
            // vendorSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            vendorSearchObj.id = "customsearch_wth_integration_vendor";
            vendorSearchObj.title = "[WTH] - Vendor";
            vendorSearchObj.isPublic = true;
            var newSearchId = vendorSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS
            var accountSearchObj = search.create({
                type: "account",
                filters:
                    [
                        ["issummary", "is", "F"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "number", label: "Number" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({ name: "description", label: "Description" }),
                        search.createColumn({ name: "type", label: "Account Type" }),
                        search.createColumn({
                            name: "formulatext",
                            formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                            label: "Subsidiary"
                        })
                    ]
            });
            // var searchResultCount = accountSearchObj.runPaged().count;
            // log.debug("accountSearchObj result count", searchResultCount);
            // accountSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            accountSearchObj.id = "customsearch_wth_integration_account";
            accountSearchObj.title = "[WTH] - Chart of Accounts";
            accountSearchObj.isPublic = true;
            var newSearchId = accountSearchObj.save();

            log.debug("newSearchId", newSearchId)



            //SS
            var salestaxitemSearchObj = search.create({
                type: "salestaxitem",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({ name: "description", label: "Description" }),
                        search.createColumn({ name: "rate", label: "Rate" }),
                        search.createColumn({
                            name: "formulatext",
                            formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                            label: "Subsidiary"
                        }),
                        search.createColumn({ name: "custrecord_nexil_tax_code_nature", label: "[NExIL] Tax Code Nature" }),
                        search.createColumn({ name: "custrecord_nexil_eleinv_referencenorm", label: "[NExIL] Reference Normative" })
                    ]
            });
            // var searchResultCount = salestaxitemSearchObj.runPaged().count;
            // log.debug("salestaxitemSearchObj result count", searchResultCount);
            // salestaxitemSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            salestaxitemSearchObj.id = "customsearch_wth_integration_taxcode";
            salestaxitemSearchObj.title = "[WTH] - Tax Code";
            salestaxitemSearchObj.isPublic = true;
            var newSearchId = salestaxitemSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS
            var itemSearchObj = search.create({
                type: "item",
                filters:
                    [
                        ["subtype", "anyof", "Purchase"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "itemid", label: "Name" }),
                        search.createColumn({
                            name: "formulatext",
                            formula: "case when{department} in ('AFC (Test)') then 1 when{department} in ('OVERHEAD') then 2 when {department} in ('S-AE') then 7 else 0  end",
                            label: "Department"
                        }),
                        search.createColumn({
                            name: "formulatext",
                            formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                            label: "Subsidiary"
                        }),
                        //search.createColumn({ name: "purchaseunit", label: "Primary Purchase Unit" }),//TODO
                        search.createColumn({ name: "purchasedescription", label: "Purchase Description" }),
                        search.createColumn({ name: "expenseaccount", label: "Expense/COGS Account" }),
                        search.createColumn({ name: "taxschedule", label: "Tax Schedule" })
                    ]
            });
            // var searchResultCount = itemSearchObj.runPaged().count;
            // log.debug("itemSearchObj result count", searchResultCount);
            // itemSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            itemSearchObj.id = "customsearch_wth_integration_item";
            itemSearchObj.title = "[WTH] - Item";
            itemSearchObj.isPublic = true;
            var newSearchId = itemSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //ss
            var departmentSearchObj = search.create({
                type: "department",
                filters:
                    [
                        ["isinactive", "is", "F"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({
                            name: "formulatext",
                            formula: "CASE   WHEN {subsidiary} LIKE '%Blazewood Limited%'        AND {subsidiary} LIKE '%Ciaobooking SRL%'        AND {subsidiary} LIKE '%HELIUM SRL%'        AND {subsidiary} LIKE '%Parent Company%'   THEN 'ALL'   ELSE     RTRIM(       CASE WHEN {subsidiary} LIKE '%Blazewood Limited%' THEN '6;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%Ciaobooking SRL%' THEN '7;' ELSE '' END ||       CASE WHEN {subsidiary} LIKE '%HELIUM SRL%' THEN '2;' ELSE '' END,     ';') END",
                            label: "Subsidiary"
                        })
                    ]
            });
            // var searchResultCount = departmentSearchObj.runPaged().count;
            // log.debug("departmentSearchObj result count", searchResultCount);
            // departmentSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            departmentSearchObj.id = "customsearch_wth_integration_department";
            departmentSearchObj.title = "[WTH] - Department";
            departmentSearchObj.isPublic = true;
            var newSearchId = departmentSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var classificationSearchObj = search.create({
                type: "classification",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({ name: "subsidiary", label: "Subsidiary" }),
                        search.createColumn({
                            name: "formulatext",
                            formula: "case when{subsidiary} in ('HELIUM SRL') then 2 when{subsidiary} in ('Blazewood Limited') then 6 when {subsidiary} in ('Ciaobooking SRL') then 7  else 0 end",
                            label: "Formula (Text)"
                        })
                    ]
            });
            // var searchResultCount = classificationSearchObj.runPaged().count;
            // log.debug("classificationSearchObj result count", searchResultCount);
            // classificationSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            classificationSearchObj.id = "customsearch_wth_integration_class";
            classificationSearchObj.title = "[WTH] - Class";
            classificationSearchObj.isPublic = true;
            var newSearchId = classificationSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var locationSearchObj = search.create({
                type: "location",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({
                            name: "formulatext",
                            formula: "case when{subsidiary} in ('HELIUM SRL') then 2 when{subsidiary} in ('Blazewood Limited') then 6 when {subsidiary} in ('Ciaobooking SRL') then 7 else 0 end",
                            label: "Subsidiary"
                        }),
                        search.createColumn({
                            name: "address",
                            join: "address",
                            label: "Address"
                        })
                    ]
            });
            // var searchResultCount = locationSearchObj.runPaged().count;
            // log.debug("locationSearchObj result count", searchResultCount);
            // locationSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            locationSearchObj.id = "customsearch2808";
            locationSearchObj.title = "[WTH] - Location";
            locationSearchObj.isPublic = true;
            var newSearchId = locationSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecord_nexil_numb_flowSearchObj = search.create({
                type: "customrecord_nexil_numb_flow",
                filters:
                    [
                        ["custrecordxxns_nf_whitless", "is", "T"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTRECORD_NEXIL_NUMB_FLOW_SUB",
                            label: "Subsidiary "
                        }),
                        search.createColumn({ name: "custrecordxxns_whitless", label: "XXNS Default Numbering" })
                    ]
            });
            // var searchResultCount = customrecord_nexil_numb_flowSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_numb_flowSearchObj result count", searchResultCount);
            // customrecord_nexil_numb_flowSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_numb_flowSearchObj.id = "customsearch_wth_integration_numb_flow";
            customrecord_nexil_numb_flowSearchObj.title = "[WTH] -  Numbering Flow";
            customrecord_nexil_numb_flowSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_numb_flowSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecord_nexil_numb_flow_transSearchObj = search.create({
                type: "customrecord_nexil_numb_flow_trans",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({ name: "custrecord_nexil_numb_ftx_ttype", label: "Transaction Type" }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTRECORD_NEXIL_NUMB_FTX_FLOWREF",
                            label: "Flow"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                            label: "Sequence"
                        }),
                        search.createColumn({ name: "custrecord_nexil_numb_ftx_eidoc", label: "EI Document type" })
                    ]
            });
            // var searchResultCount = customrecord_nexil_numb_flow_transSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_numb_flow_transSearchObj result count", searchResultCount);
            // customrecord_nexil_numb_flow_transSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_numb_flow_transSearchObj.id = "customsearch_wth_integration_flow_tran";
            customrecord_nexil_numb_flow_transSearchObj.title = "[WTH] - Numbering Flow Transaction";
            customrecord_nexil_numb_flow_transSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_numb_flow_transSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var transactionSearchObj = search.create({
                type: "transaction",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["type", "anyof", "VendBill", "VendCred"],
                        "AND",
                        ["mainline", "is", "T"],
                        "AND",
                        ["taxline", "is", "F"],
                        "AND",
                        ["status", "anyof", "VendBill:A"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "externalid", label: "External ID" }),
                        search.createColumn({ name: "statusref", label: "Status" }),
                        search.createColumn({ name: "trandate", label: "Date" }),
                        search.createColumn({ name: "entity", label: "Vendor" }),
                        search.createColumn({ name: "tranid", label: "Document Number" }),
                        search.createColumn({ name: "amount", label: "Amount Total" }),
                        search.createColumn({ name: "taxtotal", label: "Tax" }),
                        search.createColumn({ name: "currency", label: "Currency" }),
                        search.createColumn({ name: "subsidiary", label: "Subsidiary" }),
                        search.createColumn({ name: "location", label: "Location" }),
                        search.createColumn({ name: "department", label: "Department" }),
                        search.createColumn({ name: "class", label: "Class" })
                    ]
            });
            // var searchResultCount = transactionSearchObj.runPaged().count;
            // log.debug("transactionSearchObj result count", searchResultCount);
            // transactionSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            transactionSearchObj.id = "customsearch_wth_integration_bills_2";
            transactionSearchObj.title = "[WTH] - BILL - test";
            transactionSearchObj.isPublic = true;
            var newSearchId = transactionSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecord_nexil_numb_flow_transSearchObj = search.create({
                type: "customrecord_nexil_numb_flow_trans",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({
                            name: "name",
                            join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                            label: "Name"
                        }),
                        search.createColumn({
                            name: "custrecord_nexil_numb_seq_sub",
                            join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                            label: "Subsidiary"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTRECORD_NEXIL_NUMB_FTX_SEQREF",
                            label: "Internal ID"
                        })
                    ]
            });
            // var searchResultCount = customrecord_nexil_numb_flow_transSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_numb_flow_transSearchObj result count", searchResultCount);
            // customrecord_nexil_numb_flow_transSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_numb_flow_transSearchObj.id = "customsearch_wth_integration_numb_sequen";
            customrecord_nexil_numb_flow_transSearchObj.title = "[WTH] - Numbering Sequence";
            customrecord_nexil_numb_flow_transSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_numb_flow_transSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var transactionSearchObj = search.create({
                type: "transaction",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["taxline", "is", "F"],
                        "AND",
                        ["customgl", "is", "F"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "tranid", label: "Document Number" }),
                        search.createColumn({ name: "trandate", label: "Date" }),
                        search.createColumn({
                            name: "internalid",
                            join: "subsidiary",
                            label: "Subsidiary"
                        }),
                        search.createColumn({ name: "memomain", label: "Memo (Main)" }),
                        search.createColumn({
                            name: "internalid",
                            join: "location",
                            label: "Location"
                        }),
                        search.createColumn({ name: "currency", label: "Currency" }),
                        search.createColumn({ name: "exchangerate", label: "Exchange Rate" }),
                        search.createColumn({
                            name: "internalid",
                            join: "account",
                            label: "Account"
                        }),
                        search.createColumn({ name: "debitamount", label: "Amount (Debit)" }),
                        search.createColumn({ name: "creditamount", label: "Amount (Credit)" }),
                        search.createColumn({ name: "memo", label: "Memo" }),
                        search.createColumn({
                            name: "internalid",
                            join: "department",
                            label: "Department"
                        }),
                        search.createColumn({
                            name: "internalid",
                            join: "class",
                            label: "Class"
                        }),
                        search.createColumn({ name: "entity", label: "Vendor" }),
                        // search.createColumn({ name: "custbodyxxns_piva_cf", label: "Tax Number" }),
                        // search.createColumn({ name: "custbodyxxns_company_name", label: "Vendor Name " }),
                        search.createColumn({ name: "custbodyxxns_rif_bill", label: "Rif Bill " })
                    ]
            });
            // var searchResultCount = transactionSearchObj.runPaged().count;
            // log.debug("transactionSearchObj result count", searchResultCount);
            // transactionSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            transactionSearchObj.id = "customsearch_wth_journal";
            transactionSearchObj.title = "[WTH] - Journal";
            transactionSearchObj.isPublic = true;
            var newSearchId = transactionSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecordxxxns_vendor_taxcodeSearchObj = search.create({
                type: "customrecordxxxns_vendor_taxcode",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "custrecordxxxns_vendorname", label: "Vendor Name " }),
                        search.createColumn({ name: "custrecordxxns_subsidiary_vendor", label: "Subsidiary Vendor" }),
                        search.createColumn({ name: "custrecordxxns_vendor_tax_code", label: "Tax Code Vendor" })
                    ]
            });
            // var searchResultCount = customrecordxxxns_vendor_taxcodeSearchObj.runPaged().count;
            // log.debug("customrecordxxxns_vendor_taxcodeSearchObj result count", searchResultCount);
            // customrecordxxxns_vendor_taxcodeSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordxxxns_vendor_taxcodeSearchObj.id = "customsearchxxns_vendor_tax_code_search";
            customrecordxxxns_vendor_taxcodeSearchObj.title = "Vendor - Tax Code  Search";
            customrecordxxxns_vendor_taxcodeSearchObj.isPublic = true;
            var newSearchId = customrecordxxxns_vendor_taxcodeSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecordxxxns_vendor_taxcodeSearchObj = search.create({
                type: "customrecordxxxns_vendor_taxcode",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "custrecordxxxns_vendorname", label: "Vendor Name " }),
                        search.createColumn({ name: "custrecordxxns_subsidiary_vendor", label: "Subsidiary Vendor" }),
                        search.createColumn({ name: "custrecordxxns_vendor_tax_code", label: "Tax Code Vendor" })
                    ]
            });
            // var searchResultCount = customrecordxxxns_vendor_taxcodeSearchObj.runPaged().count;
            // log.debug("customrecordxxxns_vendor_taxcodeSearchObj result count", searchResultCount);
            // customrecordxxxns_vendor_taxcodeSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordxxxns_vendor_taxcodeSearchObj.id = "customsearch2818";
            customrecordxxxns_vendor_taxcodeSearchObj.title = "Custom Vendor - Tax Code  Default View";
            customrecordxxxns_vendor_taxcodeSearchObj.isPublic = true;
            var newSearchId = customrecordxxxns_vendor_taxcodeSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecord_nexil_elect_import_billSearchObj = search.create({
                type: "customrecord_nexil_elect_import_bill",
                filters:
                    [
                        ["custrecord_nexil_elect_impbill_vedid", "anyof", "@NONE@"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "contains", "td17"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "contains", "td18"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "contains", "td19"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_vendo", label: "Vendor" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_fisco", label: "Fiscal Code" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_taxid", label: "Tax Id" }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTRECORD_NEXIL_ELECT_IMPBILL_SUBID",
                            label: "Subsidiary"
                        })
                    ]
            });
            // var searchResultCount = customrecord_nexil_elect_import_billSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_elect_import_billSearchObj result count", searchResultCount);
            // customrecord_nexil_elect_import_billSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_elect_import_billSearchObj.id = "customsearch_wth_integration_vendor_sdi";
            customrecord_nexil_elect_import_billSearchObj.title = "[WTH] - Vendor SDI";
            customrecord_nexil_elect_import_billSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_elect_import_billSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecord_nexil_elect_import_billSearchObj = search.create({
                type: "customrecord_nexil_elect_import_bill",
                filters:
                    [
                        ["custrecord_nexil_elect_impbill_accou", "is", "F"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "isnot", "td17"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "isnot", "td18"],
                        "AND",
                        ["custrecord_nexil_elect_impbill_docty", "isnot", "td19"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_vendo", label: "Vendor" }),
                        search.createColumn({ name: "name", label: "Name" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_docda", label: "Document Date" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_docno", label: "Document Number" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_docty", label: "Document Type" }),
                        search.createColumn({
                            name: "internalid",
                            join: "CUSTRECORD_NEXIL_ELECT_IMPBILL_SUBID",
                            label: "Subsidiary"
                        }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_sdiid", label: "ID SDI" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_taxid", label: "Tax Id" }),
                        search.createColumn({ name: "custrecord_nexil_elect_impbill_total", label: "Total Amount" })
                    ]
            });
            // var searchResultCount = customrecord_nexil_elect_import_billSearchObj.runPaged().count;
            // log.debug("customrecord_nexil_elect_import_billSearchObj result count", searchResultCount);
            // customrecord_nexil_elect_import_billSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecord_nexil_elect_import_billSearchObj.id = "customsearch_wth_integration_bill_notacc";
            customrecord_nexil_elect_import_billSearchObj.title = "[WTH] - Bill not Accounted";
            customrecord_nexil_elect_import_billSearchObj.isPublic = true;
            var newSearchId = customrecord_nexil_elect_import_billSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecordwth_payment_methodSearchObj = search.create({
                type: "customrecordwth_payment_method",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "custrecordwth_payment_method_id", label: "[WTH] - Payment Method ID" }),
                        search.createColumn({ name: "custrecordwth_payment_method_name", label: "[WTH] - Payment Method Name" })
                    ]
            });
            // var searchResultCount = customrecordwth_payment_methodSearchObj.runPaged().count;
            // log.debug("customrecordwth_payment_methodSearchObj result count", searchResultCount);
            // customrecordwth_payment_methodSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordwth_payment_methodSearchObj.id = "customsearchwth_integration_paymentmetho";
            customrecordwth_payment_methodSearchObj.title = "[WTH] - Payment Method";
            customrecordwth_payment_methodSearchObj.isPublic = true;
            var newSearchId = customrecordwth_payment_methodSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var customrecordwht_termsSearchObj = search.create({
                type: "customrecordwht_terms",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "custrecordwth_terms_id", label: "[WTH] - Terms ID" }),
                        search.createColumn({ name: "custrecordwth_terms_name", label: "[WTH] - Terms Name" })
                    ]
            });
            // var searchResultCount = customrecordwht_termsSearchObj.runPaged().count;
            // log.debug("customrecordwht_termsSearchObj result count", searchResultCount);
            // customrecordwht_termsSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            customrecordwht_termsSearchObj.id = "customsearchwth_integration_terms";
            customrecordwht_termsSearchObj.title = "[WTH] - Terms";
            customrecordwht_termsSearchObj.isPublic = true;
            var newSearchId = customrecordwht_termsSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            var vendorSearchObj = search.create({
                type: "vendor",
                filters:
                    [
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "isperson", label: "Is Individual" }),
                        search.createColumn({ name: "companyname", label: "Company Name" }),
                        search.createColumn({ name: "email", label: "Email" }),
                        search.createColumn({ name: "subsidiary", label: "Primary Subsidiary" }),
                        search.createColumn({ name: "vatregnumber", label: "Tax Number" }),
                        search.createColumn({ name: "custentity_nexil_fiscal_code", label: "[NExIL] Fiscal Code" }),
                        search.createColumn({ name: "terms", label: "Terms" }),
                        search.createColumn({ name: "custentity_nexil_payment_method", label: "[NExIL] Payment Method" }),
                        search.createColumn({ name: "payablesaccount", label: "Default Payables Account" }),
                        search.createColumn({ name: "expenseaccount", label: "Default Expense Account" }),
                        search.createColumn({ name: "city", label: "City" }),
                        search.createColumn({ name: "state", label: "State/Province" }),
                        search.createColumn({ name: "country", label: "Country" }),
                        search.createColumn({ name: "address1", label: "Address 1" }),
                        search.createColumn({
                            name: "custrecordxxns_vendor_tax_code",
                            join: "CUSTRECORDXXXNS_VENDORNAME",
                            label: "Tax Code Vendor"
                        }),
                        search.createColumn({
                            name: "custrecord_nexil_numbflow_def",
                            join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                            label: "[NExIL] Default Numbering Flow"
                        }),
                        search.createColumn({
                            name: "custrecord_nexil_numbflow_subs",
                            join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                            label: "[NExIL] Subsidiary"
                        }),
                        search.createColumn({
                            name: "custrecord_nexil_numbflow_vend",
                            join: "CUSTRECORD_NEXIL_NUMBFLOW_VEND",
                            label: "[NExIL] Vendor Numbering Flow"
                        }),
                        // search.createColumn({ name: "custentity_2663_payment_method", label: "EFT Bill Payment" })//TODO
                    ]
            });
            // var searchResultCount = vendorSearchObj.runPaged().count;
            // log.debug("vendorSearchObj result count", searchResultCount);
            // vendorSearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            vendorSearchObj.id = "customsearchwth_integration_vendor_put";
            vendorSearchObj.title = "WTH - Vendor PUT";
            vendorSearchObj.isPublic = true;
            var newSearchId = vendorSearchObj.save();

            log.debug("newSearchId", newSearchId)

            //SS
            // var vendorbillSearchObj = search.create({
            //     type: "vendorbill",
            //     //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
            //     filters:
            //         [
            //             ["type", "anyof", "VendBill"],
            //             "AND",
            //             ["customgl", "is", "F"],
            //             "AND",
            //             ["taxline", "is", "F"],
            //             "AND",
            //             ["mainline", "is", "F"]
            //         ],
            //     columns:
            //         [
            //             search.createColumn({ name: "entity", label: "Vendor" }),
            //             search.createColumn({ name: "trandate", label: "Date" }),
            //             search.createColumn({ name: "subsidiary", label: "Subsidiary" }),
            //             search.createColumn({ name: "location", label: "Location" }),
            //             search.createColumn({ name: "memomain", label: "Memo (Main)" }),
            //             search.createColumn({ name: "custbody_nexil_numb_flowref", label: "[NExIL] Numbering Flow" }),
            //             search.createColumn({ name: "custbody_nexil_numb_ftxref", label: "[NExIL] Numbering Flow Transaction" }),
            //             search.createColumn({ name: "custbody_nexil_numb_seqref", label: "[NExIL] Numbering Sequence" }),
            //             search.createColumn({ name: "custbody_nexil_eleinv_doctype", label: "[NExIL] Document Type" }),
            //             search.createColumn({ name: "custbody_nexil_numb_vendorbillrefdate", label: "[NExIL] Vendor Bill Reference Date" }),
            //             search.createColumn({ name: "custbody_nexil_numb_vendorbillrefnum", label: "[NExIL] Vendor Bill Reference Number" }),
            //             search.createColumn({ name: "currency", label: "Currency" }),
            //             search.createColumn({ name: "exchangerate", label: "Exchange Rate" }),
            //             search.createColumn({ name: "department", label: "Department" }),
            //             search.createColumn({ name: "account", label: "Account" }),
            //             search.createColumn({ name: "memo", label: "Memo" }),
            //             search.createColumn({ name: "taxcode", label: "Tax Item" }),
            //             search.createColumn({ name: "netamountnotax", label: "imponibile" }),
            //             search.createColumn({ name: "total", label: "Amount (Transaction Total)" }),
            //             search.createColumn({ name: "item", label: "Item" }),
            //             search.createColumn({ name: "quantity", label: "Quantity" }),
            //             // search.createColumn({ name: "unit", label: "Units" }),
            //             search.createColumn({ name: "terms", label: "Terms" }),
            //             search.createColumn({ name: "custbody_nexil_payment_method", label: "[NExIL] Payment Method" })
            //         ]
            // });
            // // var searchResultCount = vendorbillSearchObj.runPaged().count;
            // // log.debug("vendorbillSearchObj result count", searchResultCount);
            // // vendorbillSearchObj.run().each(function (result) {
            // //     // .run().each has a limit of 4,000 results
            // //     return true;
            // // });


            // vendorbillSearchObj.id = "customsearchxxns_bill_put_esempio";
            // vendorbillSearchObj.title = "BILL - PUT";
            // vendorbillSearchObj.isPublic = true;
            // var newSearchId = vendorbillSearchObj.save();

            // log.debug("newSearchId", newSearchId)

            //SS
            var customrecordwth_setupSearchObj = search.create({
                type: "customrecordwth_setup",
                filters:
                    [
                        ["custrecordwth_active", "is", "T"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "custrecordwth_name", label: "WTH - Name" }),
                        search.createColumn({ name: "custrecordwth_level", label: "WTH - Level Vendor Bill" }),
                        search.createColumn({ name: "custrecordwth_internalid", label: "WTH - Internal ID" }),
                        search.createColumn({ name: "custrecordwth_active", label: "WTH - Active " }),
                        search.createColumn({ name: "custrecordwth_js", label: "WTH - JS" }),
                        search.createColumn({ name: "custrecordwth_level_je", label: "WTH - Level JE" })
                    ]
            });


            customrecordwth_setupSearchObj.id = "customsearchwth_setup";
            customrecordwth_setupSearchObj.title = " [WTH] - SET UP";
            customrecordwth_setupSearchObj.isPublic = true;
            var newSearchId = customrecordwth_setupSearchObj.save();

            log.debug("newSearchId", newSearchId)


            //SS
            var journalentrySearchObj = search.create({
                type: "journalentry",
                //settings: [{ "name": "consolidationtype", "value": "ACCTTYPE" }, { "name": "includeperiodendtransactions", "value": "F" }],
                filters:
                    [
                        ["type", "anyof", "Journal"],
                        "AND",
                        ["accounttype", "anyof", "AcctPay"],
                        "AND",
                        ["custbodyxxns_scrittura_applicata", "is", "F"],
                        "AND",
                        ["internalid", "anyof", "71211"]
                    ],
                columns:
                    [
                        search.createColumn({ name: "internalid", label: "Internal ID" }),
                        search.createColumn({ name: "trandate", label: "Date" }),
                        search.createColumn({ name: "amount", label: "Amount" }),
                        search.createColumn({ name: "entity", label: "Name" }),
                        search.createColumn({ name: "subsidiary", label: "Subsidiary" }),
                        search.createColumn({ name: "location", label: "Location" }),
                        search.createColumn({ name: "custbodyxxns_rif_bill", label: "Rif Bill " })
                    ]
            });
            // var searchResultCount = journalentrySearchObj.runPaged().count;
            // log.debug("journalentrySearchObj result count", searchResultCount);
            // journalentrySearchObj.run().each(function (result) {
            //     // .run().each has a limit of 4,000 results
            //     return true;
            // });


            journalentrySearchObj.id = "customsearchxxns_associa_journal_bill";
            journalentrySearchObj.title = "XXNS - Associa journal a bill Soldo";
            journalentrySearchObj.isPublic = true;
            var newSearchId = journalentrySearchObj.save();

            log.debug("newSearchId", newSearchId)






        }

        /**
         * Defines the function that is executed before a bundle in a target account is updated.
         * @param {Object} params
         * @param {number} params.fromVersion - Version of the bundle currently installed
         * @param {number} params.toVersion - New version of the bundle being installed
         * @since 2016.1
         */
        const beforeUpdate = (params) => {

        }

        /**
         * Defines the function that is executed after a bundle in a target account is updated.
         * @param {Object} params
         * @param {number} params.fromVersion - Version of the bundle currently installed
         * @param {number} params.toVersion - New version of the bundle being installed
         * @since 2016.1
         */
        const afterUpdate = (params) => {

        }

        /**
         * Defines the function that is executed before a bundle is uninstalled from a target account.
         * @param {Object} params
         * @param {number} params.version - Version of the bundle being uninstalled
         * @since 2016.1
         */
        const beforeUninstall = (params) => {

        }

        return { beforeInstall, afterInstall, beforeUpdate, afterUpdate, beforeUninstall }

    });