#ifndef TOKENS_H
#define TOKENS_H

#include <libpq-fe.h>

int tokens_get_balance(PGconn *conn, int player_id);
int tokens_earn(PGconn *conn, int player_id, int amount, const char *reason);
int tokens_spend(PGconn *conn, int player_id, int amount, const char *reason);
int tokens_can_afford(PGconn *conn, int player_id, int cost);

#endif