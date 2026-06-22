#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../include/game.h"
#include "../include/tokens.h"

Player* game_get_player(PGconn *conn, int player_id) {
    char query[256];
    snprintf(query, sizeof(query),
        "SELECT id, username, tokens, total_score FROM players WHERE id = %d", player_id);
    
    PGresult *res = PQexec(conn, query);
    if (PQresultStatus(res) != PGRES_TUPLES_OK || PQntuples(res) == 0) {
        PQclear(res);
        return NULL;
    }

    Player *p = malloc(sizeof(Player));
    p->player_id  = atoi(PQgetvalue(res, 0, 0));
    strncpy(p->username, PQgetvalue(res, 0, 1), sizeof(p->username)-1);
    p->tokens      = atoi(PQgetvalue(res, 0, 2));
    p->total_score = atoi(PQgetvalue(res, 0, 3));
    PQclear(res);
    return p;
}

Challenge* game_get_challenge(PGconn *conn, int challenge_id) {
    char query[256];
    snprintf(query, sizeof(query),
        "SELECT id, zone, title, difficulty, base_points, token_cost FROM challenges WHERE id = %d",
        challenge_id);

    PGresult *res = PQexec(conn, query);
    if (PQresultStatus(res) != PGRES_TUPLES_OK || PQntuples(res) == 0) {
        PQclear(res);
        return NULL;
    }

    Challenge *c = malloc(sizeof(Challenge));
    c->challenge_id = atoi(PQgetvalue(res, 0, 0));
    strncpy(c->zone,  PQgetvalue(res, 0, 1), sizeof(c->zone)-1);
    strncpy(c->title, PQgetvalue(res, 0, 2), sizeof(c->title)-1);
    c->difficulty  = atoi(PQgetvalue(res, 0, 3));
    c->base_points = atoi(PQgetvalue(res, 0, 4));
    c->token_cost  = atoi(PQgetvalue(res, 0, 5));
    PQclear(res);
    return c;
}

SubmitResult* game_submit_flag(PGconn *conn, int player_id, int challenge_id, const char *submitted) {
    SubmitResult *result = malloc(sizeof(SubmitResult));
    result->success = 0;
    result->points_earned = 0;
    result->tokens_earned = 0;

    /* Fetch correct flag */
    char query[256];
    snprintf(query, sizeof(query),
        "SELECT flag, base_points FROM challenges WHERE id = %d", challenge_id);
    PGresult *res = PQexec(conn, query);
    if (PQresultStatus(res) != PGRES_TUPLES_OK || PQntuples(res) == 0) {
        snprintf(result->message, sizeof(result->message), "Challenge not found");
        PQclear(res);
        return result;
    }

    const char *correct_flag = PQgetvalue(res, 0, 0);
    int base_points = atoi(PQgetvalue(res, 0, 1));
    PQclear(res);

    /* Check for duplicate solve */
    char dup_query[300];
    snprintf(dup_query, sizeof(dup_query),
        "SELECT id FROM submissions WHERE player_id=%d AND challenge_id=%d AND is_correct=true",
        player_id, challenge_id);
    PGresult *dup = PQexec(conn, dup_query);
    if (PQntuples(dup) > 0) {
        snprintf(result->message, sizeof(result->message), "Already solved!");
        PQclear(dup);
        return result;
    }
    PQclear(dup);

    int is_correct = (strcmp(submitted, correct_flag) == 0) ? 1 : 0;

    /* Log submission */
    char insert[512];
    snprintf(insert, sizeof(insert),
        "INSERT INTO submissions (player_id, challenge_id, submitted_flag, is_correct) VALUES (%d, %d, '%s', %s)",
        player_id, challenge_id, submitted, is_correct ? "true" : "false");
    PQexec(conn, insert);

    if (is_correct) {
        result->success = 1;
        result->points_earned = base_points;
        result->tokens_earned = base_points / 10;

        /* Update player score */
        char score_query[200];
        snprintf(score_query, sizeof(score_query),
            "UPDATE players SET total_score = total_score + %d WHERE id = %d",
            base_points, player_id);
        PQexec(conn, score_query);

        /* Award tokens */
        tokens_earn(conn, player_id, result->tokens_earned, "Challenge solved");

        /* Update leaderboard cache */
        char lb_query[400];
        snprintf(lb_query, sizeof(lb_query),
            "INSERT INTO leaderboard_cache (player_id, username, total_score, solved_count, last_updated) "
            "SELECT p.id, p.username, p.total_score, "
            "(SELECT COUNT(*) FROM submissions WHERE player_id=%d AND is_correct=true), NOW() "
            "FROM players p WHERE p.id=%d "
            "ON CONFLICT (player_id) DO UPDATE SET "
            "total_score=EXCLUDED.total_score, solved_count=EXCLUDED.solved_count, last_updated=NOW()",
            player_id, player_id);
        PQexec(conn, lb_query);

        snprintf(result->message, sizeof(result->message),
            "Correct! +%d points, +%d tokens", base_points, result->tokens_earned);
    } else {
        snprintf(result->message, sizeof(result->message), "Wrong flag. Keep trying!");
    }
    return result;
}

void game_free_player(Player *p)      { if (p) free(p); }
void game_free_challenge(Challenge *c){ if (c) free(c); }
void game_free_result(SubmitResult *r){ if (r) free(r); }