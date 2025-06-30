const { query } = require('../database');

module.exports.isAdmin = function isAdmin(memberId) {
    const sql = `SELECT * FROM member m JOIN member_role r ON m.role=r.id WHERE m.id = $1 AND role = 2`;
    return query(sql, [memberId])
        .then(function (result) {
            const rows = result.rows;
            console.log(rows, rows.length);
            if (rows.length == 1)
                return true;
            return false;
        })
        .catch(function (error) {
            throw error;
        });
};

module.exports.retrieveByUsername = function retrieveByUsername(username) {
    const sql = 'SELECT * FROM member WHERE username = $1';
    return query(sql, [username]).then(function (result) {
        const rows = result.rows;
        return rows[0];
    });
};

module.exports.retrieveAllSummary = function retrieveAllSummary(
    gender,
    productType,
    minAge,
    maxAge,
    startDate,
    endDate,
    sortBy='total_spent',
    sortOrder ='DESC'

)
{
    const sql=`SELECT * FROM get_sale_order_summary($1,$2,$3,$4,$5,$6,$7,$8);`

    const params = [
        gender || null,
        productType ||null,
        minAge ? parseInt(minAge): null,
        maxAge ? parseInt(maxAge):null,
        startDate || null,
        endDate ||null,
        sortBy || null,
        sortOrder || null
    ]
    return query ( sql,params)
        .then(function(result){
            const rows = result.rows
            if(rows.length==0){
                throw new Error('No sale order summary found')
            }
            return rows
        })
}

module.exports.retrievePopularCategories=function retrievePopularCategories(){
    const sql = 'SELECT * FROM get_popular_categories()'
    return query(sql)
        .then(result=>result.rows)
}

module.exports.retrieveTop10SellingProducts= function retrieveTop10SellingProducts(limit){
    const sql = 'SELECT * FROM get_top_selling_products($1)'
    return query(sql,[limit])
        .then(result=>result.rows)

}


