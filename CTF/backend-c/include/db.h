#ifndef DB_H
#define DB_H

#include <libpq-fe.h>

PGconn* db_connect(void);
void db_disconnect(PGconn *conn);
int db_execute(PGconn *conn, const char *query);
PGresult* db_query(PGconn *conn, const char *query);

#endif