import { reviewsSchema } from "@servicehub/shared/booking";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Text, View } from "react-native";
import { Action, Field, Message } from "./auth-ui";
import { CatalogCard, Choice, Pager, styles } from "./catalog-ui";
import { bookingRequest, useSession } from "./session";
import { Skeleton } from "./skeleton";
import { Body } from "./ui";

export function WriteReview({ bookingId }: { bookingId: string }) {
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const save = useMutation({
    mutationFn: () =>
      bookingRequest(`/bookings/${encodeURIComponent(bookingId)}/review`, {
        method: "POST",
        body: { stars, comment: comment.trim() },
      }),
    onSettled: () =>
      Promise.all([
        cache.invalidateQueries({ queryKey: ["bookings"] }),
        cache.invalidateQueries({ queryKey: ["reviews"] }),
      ]),
  });
  if (save.isSuccess) return <Body>Review submitted</Body>;
  if (!open)
    return (
      <Action secondary onPress={() => setOpen(true)}>
        Write a review
      </Action>
    );
  return (
    <>
      <Text style={styles.name}>Rate your appointment</Text>
      <Body>
        Customers and the provider can see your review without your name. Leave out personal
        details. You can submit once.
      </Body>
      <View style={styles.chips}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Choice
            key={n}
            label={n === 1 ? "1 star" : n + " stars"}
            selected={stars === n}
            disabled={save.isPending}
            onPress={() => setStars(n)}
          >
            {n + " ★"}
          </Choice>
        ))}
      </View>
      <Field
        label="Comment (optional)"
        placeholder="How was your experience?"
        multiline
        maxLength={1000}
        editable={!save.isPending}
        value={comment}
        onChangeText={setComment}
      />
      {save.isError && <Message error>{save.error.message}</Message>}
      {stars > 0 && (
        <Action pending={save.isPending} onPress={() => save.mutate()}>
          Submit review
        </Action>
      )}
      {!save.isPending && (
        <Action secondary onPress={() => setOpen(false)}>
          Cancel
        </Action>
      )}
    </>
  );
}
export function Reviews({ providerId }: { providerId: string }) {
  const { user } = useSession();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ["reviews", user?.id, providerId, page],
    enabled: open,
    retry: false,
    queryFn: async () =>
      reviewsSchema.parse(
        await bookingRequest(`/providers/${encodeURIComponent(providerId)}/reviews`, {
          query: { page: String(page) },
        }),
      ),
  });
  return (
    <>
      <Action secondary onPress={() => setOpen(!open)}>
        {open ? "Hide reviews" : "View customer reviews"}
      </Action>
      {open && (
        <>
          {query.isPending && <Skeleton label="Loading reviews" />}
          {query.isError && (
            <>
              <Message error>{query.error.message}</Message>
              <Action secondary onPress={() => void query.refetch()}>
                Try again
              </Action>
            </>
          )}
          {query.data?.reviews.length === 0 && <Body>No reviews yet.</Body>}
          {query.data?.reviews.map((review, index) => (
            <CatalogCard key={review.createdAt + index}>
              <Text accessibilityLabel={review.stars + " out of 5 stars"} style={styles.price}>
                {"★".repeat(review.stars) + "☆".repeat(5 - review.stars)}
              </Text>
              <Text style={styles.meta}>Verified appointment</Text>
              {review.comment && <Body>{review.comment}</Body>}
            </CatalogCard>
          ))}
          <Pager page={page} hasNext={query.data?.hasNext} onPage={setPage} />
        </>
      )}
    </>
  );
}
