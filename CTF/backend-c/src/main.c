#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../include/db.h"
#include "../include/game.h"
#include "../include/tokens.h"

/* Usage: ./ctf_engine <command> [args...]
   Commands:
     submit <player_id> <challenge_id> <flag>
     getplayer <player_id>
     getchallenge <challenge_id>
     balance <player_id>
     spendtoken <player_id> <amount>
*/

int main(int argc, char *argv[]) {
    if (argc < 2) {
        printf("{\"error\": \"No command given\"}\n");
        return 1;
    }

    PGconn *conn = db_connect();
    if (!conn) {
        printf("{\"error\": \"DB connection failed\"}\n");
        return 1;
    }

    if (strcmp(argv[1], "submit") == 0 && argc == 5) {
        int pid = atoi(argv[2]);
        int cid = atoi(argv[3]);
        const char *flag = argv[4];
        SubmitResult *r = game_submit_flag(conn, pid, cid, flag);
        printf("{\"success\":%s,\"points\":%d,\"tokens\":%d,\"message\":\"%s\"}\n",
            r->success ? "true" : "false",
            r->points_earned, r->tokens_earned, r->message);
        game_free_result(r);

    } else if (strcmp(argv[1], "getplayer") == 0 && argc == 3) {
        int pid = atoi(argv[2]);
        Player *p = game_get_player(conn, pid);
        if (p)
            printf("{\"id\":%d,\"username\":\"%s\",\"tokens\":%d,\"score\":%d}\n",
                p->player_id, p->username, p->tokens, p->total_score);
        else
            printf("{\"error\":\"Player not found\"}\n");
        game_free_player(p);

    } else if (strcmp(argv[1], "getchallenge") == 0 && argc == 3) {
        int cid = atoi(argv[2]);
        Challenge *c = game_get_challenge(conn, cid);
        if (c)
            printf("{\"id\":%d,\"zone\":\"%s\",\"title\":\"%s\",\"difficulty\":%d,\"points\":%d}\n",
                c->challenge_id, c->zone, c->title, c->difficulty, c->base_points);
        else
            printf("{\"error\":\"Challenge not found\"}\n");
        game_free_challenge(c);

    } else if (strcmp(argv[1], "balance") == 0 && argc == 3) {
        int bal = tokens_get_balance(conn, atoi(argv[2]));
        printf("{\"tokens\":%d}\n", bal);

    } else if (strcmp(argv[1], "spendtoken") == 0 && argc == 4) {
        int ok = tokens_spend(conn, atoi(argv[2]), atoi(argv[3]), "Hint purchased");
        printf("{\"success\":%s}\n", ok ? "true" : "false");

    } else {
        printf("{\"error\":\"Unknown command\"}\n");
    }

    db_disconnect(conn);
    return 0;
}