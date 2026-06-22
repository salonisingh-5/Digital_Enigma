#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../include/db.h"

PGconn* db_connect(void) {
    const char *conninfo = "host=localhost dbname=postgres user=postgres password=ShreyaSharma@21.8 port=5432";
    PGconn *conn = PQconnectdb(conninfo);
    if (PQstatus(conn) != CONNECTION_OK) {
        fprintf(stderr, "DB Connection error: %s\n", PQerrorMessage(conn));
        PQfinish(conn);
        return NULL;
    }
    return conn;
}

void db_disconnect(PGconn *conn) {
    if (conn) PQfinish(conn);
}

int db_execute(PGconn *conn, const char *query) {
    PGresult *res = PQexec(conn, query);
    int ok = (PQresultStatus(res) == PGRES_COMMAND_OK);
    PQclear(res);
    return ok;
}

PGresult* db_query(PGconn *conn, const char *query) {
    PGresult *res = PQexec(conn, query);
    if (PQresultStatus(res) != PGRES_TUPLES_OK) {
        fprintf(stderr, "Query failed: %s\n", PQerrorMessage(conn));
        PQclear(res);
        return NULL;
    }
    return res;
}