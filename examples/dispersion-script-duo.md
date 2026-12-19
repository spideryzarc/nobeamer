# Slide 1: Applied Statistics for Biology — Measures of Dispersion

**Speaker 2:** Imagine two groups of plants with the same average height. In one group, they're all growing steadily. In the other, some barely grow while others shoot up. Which treatment gives you a more predictable outcome?

**Speaker 2:** Today we're studying measures of dispersion. We'll learn how to describe that variability, compare biological populations, and choose a statistic that fits the data.

**Speaker 1:** And we'll actually calculate those measures. Keep a calculator nearby.

# Slide 2: What Are Measures of Dispersion?

**Speaker 2:** A measure of central tendency tells us where our observations are centered. Dispersion tells us how tightly those observations cluster around that center.

**Speaker 1:** So even with an accurate average, an individual observation could be quite far away from it.

**Speaker 2:** That's why we report a measure of spread alongside a measure of location. Together, they give us a much richer description of a biological sample.

# Slide 3: Why Does Dispersion Matter?

<!-- math-verified: diagram means=140,140 -->

**Speaker 2:** Look at the dashed line across these two charts. Both groups have a mean of 140. The blue bars fluctuate considerably, while the green bars stay closer to that line.

**Speaker 2:** The more concentrated group has an average that describes its individual observations more closely. In biology, that difference can change how we interpret an experiment or assess risk.

**Speaker 1:** This is why I'm glad my meals are hypothetical. One bite of a microwaved dinner burns your tongue, the next is frozen.

# Slide 4: Range

**Speaker 2:** Range gives us the full span of observed values. Follow the markers for the lowest and highest bars in each chart. The distance between those markers is the range.

**Speaker 2:** It's quick to calculate, and it keeps the original measurement units. Its weakness is that the entire result depends on the extremes.

**Speaker 1:** Let's see how dramatically a single observation can change it.

# Slide 5: Computing the Range

<!-- math-verified: data=[3,4,5,6,7,7,8,9,10,100], range=97, range_no_outlier=7 -->

**Speaker 1:** Most of these observations are clustered together. Then there's that 100 sitting at the end of the dataset. With it included, the range is 97.

**Speaker 1:** Temporarily leave that observation out, and the range drops to 7. Such a small change to the dataset has a huge effect on the result.

**Speaker 2:** Investigate unusual observations before deciding how to handle them. They may contain important biological information.

# Slide 6: Example 1 — Medical Appointment Duration

**Speaker 1:** Imagine you're scheduling your day around a medical appointment. All the clinics advertise the same average consultation time. Clinic A has a much narrower range, so the observed durations are more consistent.

**Speaker 1:** Clinics B and C also share the same range. We'd need more information about the individual appointments to distinguish their patterns.

**Speaker 2:** That is a limitation of the range itself. Different distributions can produce identical summary statistics.

# Slide 7: Interquartile Range

<!-- math-verified: IQR=Q3-Q1, central percentile interval=25%-75% -->

**Speaker 2:** In this quartile diagram, look at the two central colored sections. The interquartile range, or IQR, measures the distance from the first quartile to the third quartile.

**Speaker 2:** Those boundaries enclose the central half of the distribution. Extreme values have less influence on this measure, which makes it particularly useful with skewed data.

**Speaker 1:** And it pairs naturally with the median. Both focus our attention on the central portion of the observations.

# Slide 8: Example 2 — Traffic Noise and Outliers

<!-- math-verified: range_corner1=9, range_corner2=16, IQR=6 -->

**Speaker 1:** Compare the noise measurements at these two street corners. Both have the same median, but the second corner experienced a particularly loud observation.

**Speaker 1:** Notice how the range grows from 9 to 16 decibels. The IQR stays at 6 because the quartile boundaries are unchanged in this example.

**Speaker 2:** That gives us a way to describe typical variability while still recognizing that an extreme noise event occurred.

# Slide 9: Mean Absolute Deviation

**Speaker 2:** Let's move beyond the extremes and use every observation. Mean absolute deviation is the average distance of the observations from their arithmetic mean.

**Speaker 1:** Why do we need absolute values? We already know how to subtract the mean.

**Speaker 2:** Deviations below the mean are negative, and those above it are positive. Their signed sum is zero. Taking absolute values allows us to measure their magnitudes, so every distance contributes to the average.

# Slide 10: Computing the Mean Absolute Deviation

<!-- math-verified: mean=15.9, sum_abs_dev=168.2, MAD=16.82 -->

**Speaker 1:** We're back to our dataset with the large observation at the end. First, compute the mean. Then look at the last column of the table, where each distance has been made positive.

**Speaker 1:** Average those distances and we get 16.82. Notice how that extreme observation contributes a particularly large distance and also pulls the mean upward.

**Speaker 2:** Mean absolute deviation includes every observation, so it remains sensitive to unusual values.

# Slide 11: Example 3 — Growth in Wistar Rats

**Speaker 1:** These rats are growing, and their average body weight increases with age. Look at the mean absolute deviation column. The variation in body weight, measured in grams, increases as well.

**Speaker 1:** This is useful when monitoring animals during a study. Even as the overall group grows, the individual animals can follow different growth trajectories.

**Speaker 2:** Later, we'll compare dispersion relative to body size. That's another perspective on biological consistency.

# Slide 12: Variance

**Speaker 2:** Variance takes the distances from the mean and squares them. Squaring gives greater weight to large deviations, and the resulting measure is especially important for statistical inference.

**Speaker 1:** I see two denominators on the slide. Which one goes into my calculator?

**Speaker 2:** For the entire population, divide by the number of observations. When estimating population variance from a sample, use the sample size minus one. That adjustment is called Bessel's correction, and we'll explore its reasoning in statistical inference.

# Slide 13: Computing the Variance

<!-- math-verified: sum_sq=7900.9, outlier_sq=7072.81, var_pop=790.09 -->

**Speaker 1:** Compare this table with our mean absolute deviation calculation. The last column now contains squared distances. The observation at the end dominates that column.

**Speaker 1:** Treating these observations as the entire population, we average the squared distances and get a variance of 790.09.

**Speaker 2:** The squaring makes extreme observations particularly influential. It also changes our units into squared units.

# Slide 14: Alternative Formula

**Speaker 2:** There's another way to calculate population variance. The algebra lets us use the average of the squared observations and subtract the square of their average.

**Speaker 2:** Both expressions describe the same dispersion. The alternative expression lets us accumulate the data totals and squared totals during a single pass.

**Speaker 1:** That saves some bookkeeping when we're processing a long dataset.

# Slide 15: Alternative Variance Calculation

<!-- math-verified: sum_x2=10429, mean_sq=1042.9, mean2=252.81, var_pop=790.09 -->

**Speaker 1:** Look at how much narrower this calculation table is. We need the observations and their squares. The two quantities on the right then give us exactly the same population variance as before, 790.09.

**Speaker 1:** For a hand calculation, try both methods and compare how much work each requires.

**Speaker 2:** Statistical software also has to account for numerical precision when implementing variance calculations.

# Slide 16: Proof of the Alternative Formula

**Speaker 2:** The shortcut comes from expanding the squared distance in the original definition.

**Speaker 2:** Now separate the resulting sum into its terms. Because the average of the observations is the arithmetic mean, the middle term simplifies. Combining the remaining mean terms leaves the alternative expression.

**Speaker 1:** I'll grant you the algebra. Even my digital brain appreciates knowing why a shortcut works.

# Slide 17: Standard Deviation

**Speaker 2:** Standard deviation solves an interpretation problem created by variance. If we're measuring plant height in centimeters, variance is expressed in squared centimeters.

**Speaker 2:** Taking its square root brings the result back to centimeters. We can then describe the size of the spread around the mean in familiar physical units.

**Speaker 1:** And the choice of population or sample variance carries through to the corresponding standard deviation.

# Slide 18: Computing the Standard Deviation

<!-- math-verified: mean=15.9, var_pop=790.09, sd_pop=28.11 -->

**Speaker 1:** We've already done the hard part with this dataset. Taking the square root of the population variance gives us a standard deviation of about 28.11 units.

**Speaker 1:** Now try the exercise suggested at the bottom. Temporarily omit the outlier, recalculate the mean, and repeat the variance and standard deviation calculation.

**Speaker 2:** Pay attention to how the center and the spread respond when that extreme value is removed.

# Slide 19: Coefficient of Variation

**Speaker 2:** Think about the weight of a panda and the weight of an elephant. A large absolute fluctuation for a panda may be relatively small compared with an elephant's body mass.

**Speaker 1:** So we need to compare the spread with the typical size of each animal.

**Speaker 2:** That's the role of the coefficient of variation, or CV. Express the standard deviation as a percentage of the mean. It's useful for measurements with a meaningful zero and a positive mean comfortably away from zero.

# Slide 20: Computing the Coefficient of Variation

<!-- math-verified: mean=15.9, cv_pop=176.783268%, cv_samp=186.345926% -->

**Speaker 1:** For our recurring dataset, we already have the mean and both versions of the standard deviation. Select the population or sample calculation and express that spread relative to the mean.

**Speaker 1:** The population CV is about 177 percent. A percentage above 100 is entirely possible, as the standard deviation can exceed the mean.

**Speaker 2:** That large relative spread reflects the influence of the extreme observation in this dataset.

# Slide 21: Example 4 — Morphological Variability in Dogs

<!-- math-verified: weight_cv=18.423645%, length_cv=4.740958% -->

**Speaker 1:** Here we're comparing the weight and length of dogs, measured in kilograms and centimeters. The raw standard deviations have incompatible units.

**Speaker 1:** Once we express each spread as a percentage of its own mean, a clear pattern emerges. Weight varies proportionally more than body length in this sample.

**Speaker 2:** This makes the CV useful when comparing different biological measurements on meaningful ratio scales.

# Slide 22: Example 5 — Children vs. Older Adults

<!-- math-verified: sample_sd=2,2, children_cv=66.666667%, elderly_cv=3.636364% -->

**Speaker 1:** Here, the measurement units and standard deviations are identical. Both groups have a spread of two years.

**Speaker 1:** Relative to their means, though, those two years represent a much larger proportion of the children's ages. The CV reveals that difference in scale.

**Speaker 2:** A developmental interval can have a very different relative significance depending on the life stage.

# Slide 23: Summary of Measures of Dispersion

**Speaker 2:** Think of these measures as a set of tools. Range describes the total span. IQR focuses on the central portion of the distribution. Mean absolute deviation summarizes the distances from the mean.

**Speaker 2:** Variance emphasizes squared distances, and standard deviation restores the original units. The coefficient of variation describes relative spread.

**Speaker 1:** The units and sensitivity to extreme values in this table are especially useful when deciding which measure to report.

# Slide 24: Practical Guide — Choosing a Dispersion Measure

**Speaker 2:** Start by examining the shape of the data. For a reasonably symmetric distribution without influential outliers, mean and standard deviation are a natural pair.

**Speaker 2:** For skewed distributions or data with extreme observations, the median and IQR often give a more representative central summary. When comparing proportional variability across appropriate measurement scales, consider the CV.

**Speaker 1:** A histogram or box plot can help you make that choice before you reach for a formula.

# Slide 25: Case Study — Cholesterol Levels

**Speaker 1:** Let's apply these measures to a small group of patients. We have several cholesterol measurements from a preventive health checkup.

**Speaker 1:** The task is to describe how much the patients differ from one another and express that dispersion in milligrams per deciliter, a unit health professionals can interpret.

**Speaker 2:** We'll use the worked example to connect the calculations with their biological meaning.

# Slide 26: Solution — Part 1

<!-- math-verified: mean=214, signed_sum=0, sum_abs=144, sum_sq=5920 -->

**Speaker 1:** First, establish our reference point. The sample mean is 214 milligrams per deciliter. The middle columns show how far each patient's measurement falls above or below that average.

**Speaker 1:** The signed differences cancel. Look instead at the absolute distances and squared distances, which we've summed at the bottom of the table.

**Speaker 2:** Those totals give us two different perspectives on the same variability.

# Slide 27: Solution — Part 2

<!-- math-verified: range=100, MAD=28.8, var_samp=1480, sd_samp=38.47, cv=17.98% -->

**Speaker 1:** We can now finish the dispersion calculations using those totals. Since these patients form a sample, we're using the sample variance formula.

**Speaker 1:** Focus on the standard deviation of 38.47 milligrams per deciliter, and then the CV of almost 18 percent. They express the absolute and relative sizes of the spread.

**Speaker 2:** That's where these statistics become useful for interpreting the measurements.

# Slide 28: Biological and Clinical Conclusion

**Speaker 2:** Standard deviation gives us a sense of the scale of the differences between individual measurements and our sample average.

**Speaker 2:** The CV suggests moderate relative dispersion in this example. How much that variation matters clinically depends on the measurement context, individual patient values, and the relevant clinical criteria.

**Speaker 1:** A useful statistical summary brings us back to the actual patients and their measurements.

# Slide 29: Practice Exercise — Plant Growth

**Speaker 1:** Now it's your turn. We're looking at bean plants grown under different lighting conditions. Imagine you're advising the person who manages the crop.

**Speaker 1:** Your goal is to investigate average growth and the consistency of the plants' response. Look at the measurements, then choose the calculations that will help you assess both aspects.

**Speaker 2:** This exercise ties together location, absolute dispersion, and relative dispersion in a biological experiment.

# Slide 30: Analysis Questions

**Speaker 1:** Start with the means. Then use the sample standard deviations and coefficients of variation to examine the growth profiles.

**Speaker 1:** When you make your recommendation, think about the grower's priority. Predictable plant height requires you to consider variability alongside average growth. Support your decision with your results.

**Speaker 2:** Try to explain the biological meaning of your findings in a few sentences.

# Slide 31: Thank You!

**Speaker 2:** Today we've seen how measures of dispersion help us describe individual differences, compare biological groups, and interpret patterns hidden by an average.

**Speaker 1:** Use the plant exercise to put those ideas into practice.

**Speaker 2:** See you in the next lecture.
