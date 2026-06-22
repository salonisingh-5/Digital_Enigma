#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../include/tokens.h"

int tokens_get_balance(PGconn *conn, int player_id) {
    char q[128];
    snprintf(q, sizeof(q), "SELECT tokens FROM players WHERE id=%d", player_id);
    PGresult *res = PQexec(conn, q);
    if (PQresultStatus(res) != PGRES_TUPLES_OK || PQntuples(res) == 0) {
        PQclear(res); return -1;
    }
    int bal = atoi(PQgetvalue(res, 0, 0));
    PQclear(res);
    return bal;
}

int tokens_earn(PGconn *conn, int player_id, int amount, const char *reason) {
    char q[400];
    snprintf(q, sizeof(q),
        "UPDATE players SET tokens = tokens + %d WHERE id = %d; "
        "INSERT INTO token_transactions (player_id, amount, reason) VALUES (%d, %d, '%s')",
        amount, player_id, player_id, amount, reason);
    PGresult *res = PQexec(conn, q);
    int ok = (PQresultStatus(res) == PGRES_COMMAND_OK);
    PQclear(res);
    return ok;
}

int tokens_spend(PGconn *conn, int player_id, int amount, const char *reason) {
    if (!tokens_can_afford(conn, player_id, amount)) return 0;
    char q[400];
    snprintf(q, sizeof(q),
        "UPDATE players SET tokens = tokens - %d WHERE id = %d; "
        "INSERT INTO token_transactions (player_id, amount, reason) VALUES (%d, %d, '%s')",
        amount, player_id, player_id, -amount, reason);
    PGresult *res = PQexec(conn, q);
    int ok = (PQresultStatus(res) == PGRES_COMMAND_OK);
    PQclear(res);
    return ok;
}

int tokens_can_afford(PGconn *conn, int player_id, int cost) {
    return tokens_get_balance(conn, player_id) >= cost;
}