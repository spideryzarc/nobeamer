# Slide 1: Applied Statistics for Biology — Measures of Dispersion

**Speaker 2:** Imagine two batches of bean plants with the same average height. In one batch, the plants are growing quite uniformly. In the other, some have barely grown while others are shooting up. You could report the same mean for both batches and miss a really important biological difference.

**Speaker 1:** Especially if you're growing plants for a living! So how do we put a number on that difference?

**Speaker 2:** That's what measures of dispersion are for.

**Speaker 1:** Hello? Still with me?

**Speaker 2:** *(laughs)* Sorry, my attention was all over the place. Apparently, I've got high dispersion.

**Speaker 1:** Oh, that was terrible. We're barely into a statistics lecture and you're already making statistics jokes!

**Speaker 2:** Let's earn our keep. We'll work our way from the range to the interquartile range, mean absolute deviation, variance, standard deviation, and coefficient of variation. And by the end, you'll be able to choose a measure that makes sense for your own biological data.

# Slide 2: What Are Measures of Dispersion?

**Speaker 2:** In our discussion of central tendency, we were trying to find a value that summarizes where the distribution is located. Now imagine standing at that central value and looking at the observations around you. How close are they? How widely are they scattered?

**Speaker 2:** Dispersion measures that variation among observations, and we can quantify it in several ways.

**Speaker 1:** So knowing the average tells me where to look, and knowing the dispersion tells me how much individual measurements can differ.

**Speaker 2:** And those two pieces of information belong together. Look at what happens when we know only the mean.

# Slide 3: Why Does Dispersion Matter?

<!-- math-verified: diagram means=140,140 -->

**Speaker 2:** Follow the dashed line across the two charts. Both groups have a mean of 140. But look at the blue bars. Some are far above that line and some are far below. The green bars are much more concentrated. If these represented the responses of individual organisms, the two groups would have quite different levels of consistency.

**Speaker 1:** It's the microwave dinner problem. One bite is practically an ice cube, the next one burns your mouth. The average temperature sounds lovely!

**Speaker 2:** A mean is often a better representative of individual observations when the data are concentrated around it. In biology and health, a wide spread can also reveal important differences in how organisms respond. Let's start with the simplest way to measure the extent of that spread.

# Slide 4: Range

<!-- math-verified: diagram ranges=150,40 -->

**Speaker 2:** The range is the difference between the largest and smallest observations. The colored markers in this diagram identify those two extremes. See how the blue group's range spans 150 units, while the green group's spans 40?

**Speaker 1:** That's wonderfully quick. Find the highest value, find the lowest, subtract.

**Speaker 2:** And suppose we change one of the bars in between, leaving the extremes where they are. Would the range change?

**Speaker 1:** It would stay exactly the same. The middle observations tell us nothing through that particular statistic. I can already see a problem here.

# Slide 5: Computing the Range

<!-- math-verified: data=[3,4,5,6,7,7,8,9,10,100], range=97, range_no_outlier=7 -->

**Speaker 1:** Here it is! Start by finding the two extremes of this dataset. Our smallest observation is 3, and our largest is 100. Subtract the minimum from the maximum and we get 97.

**Speaker 1:** Now, most of those observations are close together. Let's see what happens if we leave the unusual value, 100, out temporarily. The minimum is still 3, but the new maximum is 10. The range drops to 7.

**Speaker 2:** From 97 down to 7 after removing a single observation? That's quite a change.

**Speaker 1:** It demonstrates how sensitive the range is. In a real experiment, investigate an outlier before deciding what to do with it. It could be a measurement error, or it could be the most biologically interesting observation you've collected.

# Slide 6: Example 1 — Medical Appointment Duration

**Speaker 1:** Suppose you're trying to schedule a doctor's appointment around a busy day. Each clinic in this table has an average consultation time of 5 minutes. Would you expect the same experience at all of them?

**Speaker 2:** Clinic A has a range of 2 minutes. That tells us its observed appointment durations are relatively close together.

**Speaker 1:** Clinics B and C have much wider ranges, at 8 minutes. The table also describes different service patterns for them.

**Speaker 1:** But notice something interesting. Their mean and range match. To understand which clinic has the more unpredictable routine, we would need information beyond those two summaries, such as the distribution of individual appointment durations.

**Speaker 2:** How can we focus our description on the main body of the data when the extreme values are unusual?

# Slide 7: Interquartile Range

<!-- math-verified: central percentile interval=25%-75%, IQR=Q3-Q1 -->

**Speaker 2:** Remember the quartiles? Imagine sorting the observations from smallest to largest. The first quartile marks the lower quarter of the distribution, and the third quartile marks the upper boundary of the central portion.

**Speaker 2:** In the diagram, look at the two colored bands between those boundaries. That interval covers the middle 50 percent. Subtract the first quartile from the third, and you get the interquartile range, or IQR.

**Speaker 1:** So a very unusual maximum can sit way out beyond the third quartile without necessarily changing either of the boundaries. That's handy.

**Speaker 2:** Especially for skewed distributions. The median gives us a robust measure of central tendency, and the IQR describes the spread of the central observations. Both keep the units of the original measurements.

# Slide 8: Example 2 — Traffic Noise and Outliers

<!-- math-verified: range_corner1=9, range_corner2=16, IQR=6 -->

**Speaker 1:** Let's see that in action. We're monitoring noise at two street corners. The typical level, as measured by the median, is 55 decibels in both cases.

**Speaker 1:** Corner one ranges from 51 to 60 decibels, a span of 9. At corner two, we see an unusually loud reading of 67, while the minimum stays the same. Its range jumps to 16 decibels.

**Speaker 2:** And the IQR?

**Speaker 1:** Still 6 decibels at both corners, because the quartile boundaries remain the same in this example.

**Speaker 2:** That's a practical demonstration of robustness. The extreme reading may matter if we're evaluating exposure to exceptionally loud noise. The IQR gives us an additional description of the ordinary spread. Now let's look at a measure that uses every observation.

# Slide 9: Mean Absolute Deviation

**Speaker 2:** For the mean absolute deviation, or MAD, we measure how far each observation is from the arithmetic mean. Then we average those distances.

**Speaker 1:** Hold on. If I subtract the mean from every observation and add those results, what happens to all the negative ones?

**Speaker 2:** Great place to pause. Deviations below the mean are negative. Those above it are positive. Since we're measuring from the arithmetic mean, the signed deviations always sum to zero.

**Speaker 2:** Taking the absolute value turns both sides into distances. Every observation contributes its distance to the total, and dividing by the number of observations gives the average absolute deviation. Let's follow those steps in the table.

# Slide 10: Computing the Mean Absolute Deviation

<!-- math-verified: n=10, mean=15.9, first_dev=-12.9, outlier_dev=84.1, sum_abs=168.2, MAD=16.82, outlier_share=50% -->

**Speaker 1:** We're back to the dataset with the outlier. Start with the central reference, the mean of 15.9. Then take a look at the first observation. Its value is 3, so subtracting the mean gives negative 12.9.

**Speaker 1:** In the final column, that becomes positive 12.9, because we're measuring distance. The observation of 100 contributes a distance of 84.1.

**Speaker 2:** Look at the sum at the bottom. The signed differences cancel, while the absolute differences add up to 168.2.

**Speaker 1:** Divide that total by the ten observations, and there we have our mean absolute deviation of 16.82. It's expressed in the same units as the data.

**Speaker 2:** Notice that the unusual observation alone contributes half of the total absolute distance. MAD involves all the data and can still be sensitive to an extreme observation.

# Slide 11: Example 3 — Growth in Wistar Rats

<!-- math-verified: reported mean_30=101.8, rounded_mean_30=102, reported mean_46=169, MAD_30=9.2, MAD_46=16 -->

**Speaker 1:** Here we're following the body weight of Wistar rats as they age. At 30 days, their mean weight is about 102 grams. At 46 days, it's 169 grams.

**Speaker 1:** Naturally, we're interested in how much the animals have grown. But look at the mean absolute deviation column. It increases from 9.2 grams to 16 grams. The spread in absolute body weight has increased too.

**Speaker 2:** That tells us the growth process produces individual differences. And it raises another question. Since the animals have become heavier, is the increase in variability large relative to their new body size? We'll be able to answer questions like that when we get to the coefficient of variation.

# Slide 12: Variance

**Speaker 2:** Variance offers another way to deal with these signed deviations. We square the signed deviations.

**Speaker 2:** Squaring removes the negative signs and gives especially large deviations much more influence. That makes variance mathematically useful, particularly in statistical inference.

**Speaker 1:** I've got two formulas in front of me. One has the number of observations at the bottom, and the other has that number minus one. Which one am I supposed to use?

**Speaker 2:** If we have the complete population we wish to describe, divide by the number of observations. If we have a sample and want to estimate population variance, we use the sample size minus one.

**Speaker 2:** That's Bessel's correction. When the mean itself is estimated from the sample, the deviations are constrained to sum to zero. We'll come back to the reasoning behind that correction in statistical inference.

# Slide 13: Computing the Variance

<!-- math-verified: outlier_dev=84.1, outlier_sq=7072.81, sum_sq=7900.90, outlier_share=89.519042%, var_pop=790.09 -->

**Speaker 1:** We begin with precisely the same mean and deviations as before. This time, look at how the numbers grow across the last column when we square them.

**Speaker 1:** The deviation of 84.1 for that observation of 100 becomes 7,072.81. The entire sum of squares is 7,900.90.

**Speaker 2:** Wow! Almost 90 percent of the total squared distance comes from that single observation.

**Speaker 1:** Now divide the total by ten, treating these observations as our population. The variance is 790.09.

**Speaker 2:** Compare the contributions of that observation to the two measures we've calculated. Squaring the deviations accentuates large differences much more strongly than taking their absolute values. And notice something else. Our variance is now in squared units, which will become important shortly.

# Slide 14: Alternative Formula

**Speaker 2:** There's an algebraically equivalent expression for the population variance. Notice that it uses the mean of the squared values and the square of the mean.

**Speaker 1:** Before we move on, those sound dangerously similar!

**Speaker 2:** They describe different operations. For the first, you square the individual observations before averaging them. For the second, you calculate the mean and then square it. The difference between the two gives the population variance.

**Speaker 1:** For a computer, it's a useful simplification. We can accumulate the sum and the squared sum in a single pass through the data. For numerical accuracy, statistical software may use more stable algorithms, especially with large, closely spaced values.

# Slide 15: Alternative Variance Calculation

<!-- math-verified: mean=15.9, sum_x2=10429, mean_sq=1042.9, mean2=252.81, var_pop=790.09 -->

**Speaker 1:** Let's see whether the shortcut really works. Square the original observations directly. At the bottom of this smaller table, the squared values add up to 10,429.

**Speaker 1:** Averaging those squares gives 1,042.9. Our mean from earlier was 15.9, which becomes 252.81 when we square it.

**Speaker 2:** And when you subtract the second quantity from the first?

**Speaker 1:** We get 790.09 again! That's the same population variance as the deviation-based calculation, and we never had to construct the deviation column.

**Speaker 2:** Of course, these formulas coincide for a mathematical reason. Let's see where it comes from.

# Slide 16: Proof of the Alternative Formula

**Speaker 2:** If we expand the square of the difference between an observation and the mean, we obtain the squared observation, the cross term, and the squared mean. Now distribute the summation across those terms...

**Speaker 1:** *(interrupting, laughing)* Hold on, professor! Please tell me we're still teaching biology.

**Speaker 2:** *(laughs)* I promise to keep it short. The trick is that the mean stays constant inside the summation.

**Speaker 2:** When we average the cross terms, the observations average to that same mean. The cross term contributes minus twice the squared mean, and the last term contributes the squared mean. Combining them leaves the mean of squares minus the square of the mean.

**Speaker 1:** I can live with that. Now, can you give me a measure that doesn't have units like grams squared?

# Slide 17: Standard Deviation

**Speaker 2:** That's precisely where standard deviation comes in. Variance is expressed in squared units, which can be awkward when describing biological variation.

**Speaker 2:** Simply take the square root of the variance and you get a measure of the scale of the deviations in the original units. If we're measuring length in centimeters, the standard deviation is in centimeters.

**Speaker 1:** And if we have sample data, we take the square root of the sample variance. If we have the full population, we use the population variance. The choice we made earlier carries forward.

**Speaker 2:** It expresses the scale of spread around the mean and gives larger distances more influence because it comes from squared deviations.

# Slide 18: Computing the Standard Deviation

<!-- math-verified: mean=15.9, var_pop=790.09, sd_pop=28.11 -->

**Speaker 1:** We can use the population variance we've already found, 790.09. Take its square root. The result is about 28.11 in the original measurement units.

**Speaker 2:** And remember, the mean is just 15.9. The large standard deviation is another indication of the spread created by our extreme observation.

**Speaker 1:** Here's a challenge. Try recalculating the standard deviation without that observation of 100.

**Speaker 1:** You'll need a new mean before you calculate the new deviations. Compare the result with what we have here, and think about why the change occurs.

# Slide 19: Coefficient of Variation

**Speaker 2:** If I told you that elephant weights vary more in kilograms than panda weights, what would that tell you about how consistent the groups are?

**Speaker 1:** An elephant already weighs a whole lot more than a panda. I would want to know how big that variation is relative to each animal's typical weight.

**Speaker 2:** That's the coefficient of variation, or CV. Divide the standard deviation by the mean and express the ratio as a percentage.

**Speaker 2:** It allows us to compare proportional dispersion for quantities measured on scales with a meaningful zero, even if their units or means differ. We also need to be careful when the mean is close to zero, because division by a very small positive number can produce unstable percentages.

# Slide 20: Computing the Coefficient of Variation

<!-- math-verified: mean=15.9, sd_pop=28.108540, sd_sample=29.629002, cv_pop=176.783268%, cv_sample=186.345926% -->

**Speaker 1:** Start with our familiar population mean of 15.9. The population standard deviation is about 28.11. Taking their ratio and converting to a percentage gives a CV of approximately 176.8 percent.

**Speaker 2:** A percentage greater than 100 can look surprising. Why is that possible?

**Speaker 1:** Because we're comparing a scale of spread with a mean. The standard deviation can be larger than the mean, especially in a highly dispersed dataset like ours. There is no upper bound of 100 percent.

**Speaker 1:** If we treat the data as a sample, we use the sample standard deviation of about 29.63 instead and get approximately 186 percent. Keep the population and sample calculations consistent.

# Slide 21: Example 4 — Morphological Variability in Dogs

<!-- math-verified: weight_cv=18.423645%, length_cv=4.740958%, ratio=3.886060 -->

**Speaker 1:** Here are two measurements taken on the same group of dogs. Body weight is in kilograms, and body length is in centimeters. Compare the standard deviations. Which one is greater?

**Speaker 2:** Numerically, the length has a larger standard deviation, but that's an entirely different unit. A comparison based on those numbers alone is misleading.

**Speaker 1:** So we scale each standard deviation by its own mean. The CV for weight is 18.4 percent, while the CV for length is 4.7 percent.

**Speaker 2:** The weight is proportionally nearly four times as variable as the length in this sample. That's a meaningful comparison on a common relative scale.

# Slide 22: Example 5 — Children vs. Older Adults

<!-- math-verified: children=[1,3,5], older_adults=[53,55,57], mean_children=3, mean_older=55, sd_sample=2,2, CV_children=66.666667%, CV_older=3.636364% -->

**Speaker 2:** Here's a particularly striking example. Our groups now share the same measurement units and the same sample standard deviation of two years.

**Speaker 1:** But two years around a mean of three is a big relative spread. For the children, the CV is 66.7 percent.

**Speaker 1:** The older adults have a mean age of 55, and that same two-year standard deviation gives a CV of about 3.6 percent.

**Speaker 2:** Consider how different a two-year interval can be in early childhood compared with a much later stage of life. Both the absolute variability and the relative variability provide useful information.

# Slide 23: Summary of Measures of Dispersion

**Speaker 2:** Let's organize our toolbox. Range describes the extent from the smallest to the largest observation. IQR describes the central portion and is useful when the extremes may distort the total span.

**Speaker 2:** Mean absolute deviation describes average distance from the mean. Variance measures squared dispersion, standard deviation brings it back to the original units, and the CV expresses spread relative to the mean.

**Speaker 1:** If you're taking a screenshot of one slide today, this would be a very good candidate.

**Speaker 2:** Keep the columns for units, sensitivity to outliers, and interpretation in mind. Those are the clues for choosing a statistic for your own study.

# Slide 24: Practical Guide — Choosing a Dispersion Measure

**Speaker 2:** Before you calculate anything, inspect the distribution. If it's reasonably symmetric and there are no influential outliers, reporting the mean alongside the standard deviation makes good use of the available data.

**Speaker 1:** And if you have a long tail of unusual observations or a very skewed distribution?

**Speaker 2:** Report the median and IQR to describe the center and spread of the main body of the data.

**Speaker 1:** What if we're comparing the consistency of body weight and body length, or groups whose mean values are very different?

**Speaker 2:** Then the coefficient of variation can be a useful additional summary, provided the measurement scales and means suit a relative comparison. Let's apply these ideas to an example where we know the observations.

# Slide 25: Case Study — Cholesterol Levels

**Speaker 1:** During a health checkup, five adults have their serum cholesterol measured in milligrams per deciliter. Look at the individual measurements in the slide. There are considerable differences between patients.

**Speaker 2:** So even if we have a group average, we'd like to know how much the individual measurements vary. How can we express that variation in a meaningful unit for a health professional?

**Speaker 1:** Let's work through the measurements instead of jumping straight to a statistical summary.

# Slide 26: Solution — Part 1

<!-- math-verified: n=5, sum=1070, mean=214, deviations=[46,-54,-14,-4,26], sum_dev=0, sum_abs=144, sum_sq=5920 -->

**Speaker 1:** Add the five cholesterol values and divide by five. The mean is 214 milligrams per deciliter. We'll use that as the reference throughout the calculation.

**Speaker 1:** The first patient's measurement is 260, so the deviation is positive 46. The second patient's measurement is 160, a deviation of negative 54.

**Speaker 2:** These two patients illustrate the problem with using signed distances. One deviation is positive, the other negative, even though both indicate differences from the mean.

**Speaker 1:** The sum of all the signed deviations is zero. But when we sum the absolute distances, we obtain 144. When we sum the squared distances, we obtain 5,920. Remember those two totals. We'll use them in the next calculation.

# Slide 27: Solution — Part 2

<!-- math-verified: range=100, MAD=28.8, var_sample=1480, sd_sample=38.47, cv=17.98% -->

**Speaker 1:** First, the range. Subtract the minimum of 160 from the maximum of 260, and we obtain 100 milligrams per deciliter. Divide the sum of absolute deviations, 144, by five to get our MAD of 28.8.

**Speaker 2:** And for the variance, we're using a sample of patients. Which denominator did we need in that situation?

**Speaker 1:** The sample size minus one. That means dividing 5,920 by four, giving a variance of 1,480 in squared units.

**Speaker 1:** Take the square root and we obtain a sample standard deviation of 38.47 milligrams per deciliter. That's back in the clinical measurement units.

**Speaker 2:** Finally, express that standard deviation relative to the mean of 214. The CV is 17.98 percent. Now we have several complementary descriptions of the same group.

# Slide 28: Biological and Clinical Conclusion

<!-- math-verified: sd_sample=38.5 (rounded), CV=18% (rounded) -->

**Speaker 2:** Our sample standard deviation is roughly 38.5 milligrams per deciliter. That gives a health professional a sense of the absolute scale of differences around the group's mean.

**Speaker 1:** And the coefficient of variation is roughly 18 percent. It's another way to describe that scale of variation, this time in relation to the group's mean.

**Speaker 2:** The slide characterizes that relative variation as moderate. The clinical importance still depends on the individual measurements, the patients' circumstances, and the appropriate clinical criteria. The statistics help us describe the dispersion so we can ask more informed clinical questions.

# Slide 29: Practice Exercise — Plant Growth

**Speaker 1:** Time to get back to those bean plants from the beginning. A research team has grown them under two different lighting conditions and measured their stem heights.

**Speaker 1:** Imagine you're advising a grower who wants to understand how the crops respond to the different conditions. You should consider how well the plants grow on average, and how consistently individual plants grow.

**Speaker 2:** That's the distinction we've spent this lecture exploring. Use the observations in the slide to see what you can learn about the center and spread of a biological response.

# Slide 30: Analysis Questions

**Speaker 1:** Start by finding the arithmetic mean of each group. Then use the sample standard deviation to describe the absolute dispersion of each set of heights.

**Speaker 2:** Remember to use the sample variance formula when you calculate the standard deviation. The CV will help you assess dispersion in relation to the mean height.

**Speaker 1:** You should then be able to recommend which condition best suits a grower who values predictable stem height. Justify your recommendation using the data and explain what the statistics mean biologically.

**Speaker 2:** Make sure your argument addresses both parts of the question, average growth and individual variation.

# Slide 31: Thank You!

**Speaker 2:** We've seen how measures of dispersion complement the mean and reveal differences that an average can hide. Whether you're working with plants, animals, or health measurements, describing variation is part of understanding the data.

**Speaker 1:** Give the plant exercise a try. Thanks for spending a little time with us today!

**Speaker 2:** See you in the next lecture.
