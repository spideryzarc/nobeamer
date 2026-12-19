---
marp: true
theme: nobeamer
paginate: true
size: 16:9
title: "Applied Statistics for Biology — Lecture 05"
author: "Albert Einstein Fernandes Muritiba"
description: "Measures of dispersion — range, interquartile range, mean absolute deviation, variance, standard deviation, and coefficient of variation."
transition: nobeamer
---

<!-- _class: lead -->

![bg left:45%](images/title5.png)

# Applied Statistics for Biology

## Lecture 05 — Measures of Dispersion

- Range
- Variance
- Standard Deviation
- Coefficient of Variation
- [Video Lecture](https://youtu.be/-y_wvpsybiQ)

---

## What Are **Measures of Dispersion?**

> [DEF](#card) Measures that quantify the **variability** or **spread** of a dataset.

- They measure how far observations **deviate** from the center.

> While central tendency indicates **location**, dispersion indicates the **homogeneity** of the dataset.

![bg right:45%](images/dandelion_dispersion.jpg)

---

<!-- _class: cols-2 -->

## Why Does Dispersion Matter❓

![drop-shadow 90%](images/disp.drawio.svg)

> Like microwaved food: part stays *frozen* 🧊 and the other part is **scalding** 🔥 — on average, it's perfect!

![split]()

> [01](#card) **The mean is not enough**: Groups with the **same mean** can behave in opposite ways.

> [02](#card) **Indicates representativeness**: The smaller the dispersion, the **more reliable** and representative the mean is.

> [03](#card) **Prevents misleading conclusions**: In biology and health, variability reveals **heterogeneity** and risk.

---

## Range ($R$)

![bg right:45% fit drop-shadow 90%](images/amp.drawio.svg)

> [DEF](#card) The **difference** between the **maximum** and **minimum** values in a dataset.

$$R = \max(x) - \min(x)$$

- **Advantage:** Simple and immediate measure of the total span of the data.
- **Limitation:** Depends on only 2 values; changes in intermediate observations do not affect the result.

---

<!-- math-verified: data=[3,4,5,6,7,7,8,9,10,100], range=97, range_no_outlier=7 -->

### 🧮 Computing the **Range**

```text
Data: 3, 4, 5, 6, 7, 7, 8, 9, 10, 100
```

- **Minimum**: 3
- **Maximum**: 100
- **Range**: $100 - 3 = 97$

Without the *outlier* (100):

- **Minimum**: 3
- **Maximum**: 10
- **Range**: $10 - 3 = 7$

![bg right:45%](images/dandelion_dispersion.jpg)

---

<!-- Reference: adapted from Sonia Vieira, Introdução à Bioestatística, Chapter 4 (Example 4.11) -->

### Example 1: Medical Appointment Duration

![bg left:33%](images/doc.jpg)

> [](#d) Can we say that appointment times are equivalent across all 3 clinics?

| Clinic | Mean (min) | Range (min) | Service Profile |
| :--- | ---: | ---: | ---: |
| **A** | $5.0$ | $2.0$ | Predictable and homogeneous |
| **B** | $5.0$ | $8.0$ | Moderate variability |
| **C** | $5.0$ | $8.0$ | Unpredictable |

> 🩺 The same mean hides opposite routines; the range reveals the extent of variability.

---

## Interquartile Range ($IQR$)

> [DEF](#card) The difference between the third quartile ($Q_3$) and the first quartile ($Q_1$), measuring the spread of the **middle $50\%$** of the data.

$$IQR = Q_3 - Q_1$$

- **Resistant to *outliers***: Ignores the extremes (lowest $25\%$ and highest $25\%$ of values).
- **Ideal partner for the Median**: Preferred dispersion measure for **skewed** data or data with *outliers*.
- **Units**: Keeps the same unit as the original data.

![bg right:35% fit drop-shadow 90%](images/separatrizes.drawio.svg)

---

<!-- Reference: adapted from Sonia Vieira, Introdução à Bioestatística, Chapter 4 (Examples 4.2 and 4.5) -->

### Example 2: Traffic Noise and Outliers

![bg right:35%](images/city_traffic_noise.jpg)

> [](#d) Traffic noise levels were measured at two street corners over 5 days, with the same median. How does an extreme value (*outlier*) affect the Range compared to the Interquartile Range ($IQR$)?

| Corner | Median (dB) | Range (dB) | IQR (dB) |
| :--- | ---: | ---: | ---: |
| **Corner 1** | $55$ | $9$ ($60 - 51$) | $6$ ($58 - 52$) |
| **Corner 2** | $55$ | $\mathbf{16}$ ($67 - 51$) | $\mathbf{6}$ ($58 - 52$) |

> 🔊 The range is strongly distorted by the *outlier* ($67\text{ dB}$), while the $IQR$ stays robust ($6\text{ dB}$).

---

## Mean Absolute Deviation ($MAD$)

> [DEF](#card) The average absolute distance of each observation from the dataset mean.

$$MAD = \dfrac{\sum_{i=1}^{n} |x_i - \bar{x}|}{n}$$

- Keeps the same unit as the original data.
- Every observation contributes to the $MAD$.

> Do you remember what happens if we sum the deviations without taking the absolute value?

![bg left:25%](images/dandelion_dispersion.jpg)

---

<!-- _class: cols-2 -->
<!-- math-verified: n=10, sum_x=159.0, mean=15.9, sum_abs_dev=168.20, MAD=16.82 -->

### 🧮 Computing the **Mean Absolute Deviation**

```text
Data (n=10): 3, 4, 5, 6, 7, 7, 8, 9, 10, 100
```

| $i$ | $x_i$ | $x_i - \bar{x}$ | $\vert x_i - \bar{x} \vert$ |
| ---: | ---: | ---: | ---: |
| 1 | 3 | -12.9 | 12.9 |
| 2 | 4 | -11.9 | 11.9 |
| 3 | 5 | -10.9 | 10.9 |
| 4 | 6 | -9.9 | 9.9 |
| 5 | 7 | -8.9 | 8.9 |
| 6 | 7 | -8.9 | 8.9 |
| 7 | 8 | -7.9 | 7.9 |
| 8 | 9 | -6.9 | 6.9 |
| 9 | 10 | -5.9 | 5.9 |
| 10 | 100 | 84.1 | 84.1 |
| **Sum** | **159.0** | **0.0** | **168.20** |
| **Mean** | **15.9** | **0.0** | **16.82** |

![split]()

<div class="math-resolution">

**Mean ($\bar{x}$):** $\bar{x} = \dfrac{159}{10} = 15.9$

**Mean Absolute Deviation ($MAD$):**

$$MAD = \dfrac{\sum |x_i - \bar{x}|}{n} = \dfrac{168.2}{10} = 16.82$$

</div>

---

<!-- Reference: adapted from Sonia Vieira, Introdução à Bioestatística, Chapter 4 (Example 4.5.6) -->

### Example 3: Growth in Wistar Rats

![bg right:33%](images/lab_mouse_anesthetic.jpg)

> [](#d) Tracking the weight of Wistar rats from 30 to 46 days of age shows a substantial increase in the mean. What else can we extract from the data?

| Age (days) | Mean (g) | $MAD$ (g) | Variability Profile |
| :---: | ---: | ---: | :--- |
| **30** | $101.8$ | $9.2$ | Smaller average deviation (more homogeneous) |
| **46** | $169.0$ | $16.0$ | Larger average deviation (nearly doubled) |

> 🐀 Growth raises the mean and amplifies individual differences, increasing the mean absolute deviation.

---

## Variance ($\sigma^2$ or $s^2$)

> [DEF](#card) Measures the average squared dispersion around the arithmetic mean.

- **Population ($\sigma^2$)**: Data from the entire population:
  $$\sigma^2 = \dfrac{\sum (x_i - \bar{x})^2}{n}$$
- **Sample ($s^2$)**: Data drawn from a sample:
  $$s^2 = \dfrac{\sum (x_i - \bar{x})^2}{n-1}$$

<br>

> Dividing by $n-1$ (*Bessel's correction*) will make more sense when we cover **statistical inference**.

![bg left:20%](images/dandelion_dispersion.jpg)

---

<!-- _class: cols-2 -->
<!-- math-verified: sum_sq=7900.90, outlier_sq=7072.81, var_pop=790.09 -->

### 🧮 Computing the **Variance**

```text
Data (n=10): 3, 4, 5, 6, 7, 7, 8, 9, 10, 100
```

| $i$ | $x_i$ | $x_i - \bar{x}$ | $(x_i - \bar{x})^2$ |
| ---: | ---: | ---: | ---: |
| 1 | 3 | -12.9 | 166.41 |
| 2 | 4 | -11.9 | 141.61 |
| 3 | 5 | -10.9 | 118.81 |
| 4 | 6 | -9.9 | 98.01 |
| 5 | 7 | -8.9 | 79.21 |
| 6 | 7 | -8.9 | 79.21 |
| 7 | 8 | -7.9 | 62.41 |
| 8 | 9 | -6.9 | 47.61 |
| 9 | 10 | -5.9 | 34.81 |
| 10 | 100 | 84.1 | 7,072.81 |
| **Sum** | **159.0** | **0.0** | **7,900.90** |
| **Mean** | **15.9** | **0.0** | **790.09** |

![split]()

<div class="math-resolution">

**Mean ($\bar{x}$):** $\bar{x} = \dfrac{159}{10} = 15.9$

**Population Variance ($\sigma^2$):**

$$\sigma^2 = \dfrac{\sum (x_i - \bar{x})^2}{n} = \dfrac{7,900.9}{10} = 790.09$$

</div>

> The **outlier** 100 alone accounts for 7,072.81 of the 7,900.90 total sum of squares!

---

### Alternative Formula

> [](#d) By rearranging the original formula algebraically, we obtain a much more efficient form.

$$\sigma^2 = \dfrac{\sum_{i=1}^{n} x_i^2}{n} - \bar{x}^2$$

- **Efficiency**: Processes the data in a **single pass**, accumulating $\sum x_i$ and $\sum x_i^2$.
- **Convenience**: Avoids computing each individual deviation $(x_i - \bar{x})$.

> 💡 Variance = Mean of the squares minus the square of the mean.

![bg left:20%](images/dandelion_dispersion.jpg)

---

<!-- _class: cols-2 -->
<!-- math-verified: sum_x2=10429.0, mean_sq=1042.9, mean2=252.81, var_pop=790.09 -->

#### 🧮 Alternative **Variance** Calculation

```text
Data (n=10): 3, 4, 5, 6, 7, 7, 8, 9, 10, 100
```

| $i$ | $x_i$ | $x_i^2$ |
| ---: | ---: | ---: |
| 1 | 3 | 9 |
| 2 | 4 | 16 |
| 3 | 5 | 25 |
| 4 | 6 | 36 |
| 5 | 7 | 49 |
| 6 | 7 | 49 |
| 7 | 8 | 64 |
| 8 | 9 | 81 |
| 9 | 10 | 100 |
| 10 | 100 | 10,000 |
| **Sum** | **159.0** | **10,429.0** |
| **Mean** | **15.9** | **1,042.9** |

![split]()

<div class="math-resolution">

**Mean of Squares:** $\dfrac{\sum x_i^2}{n} = \dfrac{10,429}{10} = 1,042.9$

**Square of Mean:** $\bar{x}^2 = 15.9^2 = 252.81$

**Population Variance ($\sigma^2$):**

$$\sigma^2 = 1,042.9 - 252.81 = 790.09$$

</div>

<br>

> For *computers*, it's much faster this way. **What about for you?**

---

#### Proof of the Alternative Formula

<div class="math-resolution">

$$\sigma^2 = \dfrac{1}{n} \sum_{i=1}^{n} (x_i - \bar{x})^2$$

$$= \dfrac{1}{n} \sum_{i=1}^{n} \left( x_i^2 - 2x_i\bar{x} + \bar{x}^2 \right)$$

$$= \dfrac{1}{n} \sum_{i=1}^{n} x_i^2 - 2\bar{x} \underbrace{\left(\dfrac{1}{n} \sum_{i=1}^{n} x_i\right)}_{= \bar{x}} + \underbrace{\dfrac{1}{n} \sum_{i=1}^{n} \bar{x}^2}_{= \bar{x}^2}$$

$$= \dfrac{1}{n} \sum_{i=1}^{n} x_i^2 - 2\bar{x}^2 + \bar{x}^2$$

$$= \dfrac{\sum_{i=1}^{n} x_i^2}{n} - \bar{x}^2 \quad \blacksquare$$

</div>

![bg left:20%](images/dandelion_dispersion.jpg)

---

## Standard Deviation ($\sigma$ or $s$)

> [DEF](#card) The positive square root of the variance, returning dispersion to the original units of the data.

- **Population ($\sigma$)**: Used for the complete dataset (population):
  $$\sigma = \sqrt{\sigma^2} = \sqrt{\dfrac{\sum (x_i - \bar{x})^2}{n}}$$
- **Sample ($s$)**: Used when working with sample data:
  $$s = \sqrt{s^2} = \sqrt{\dfrac{\sum (x_i - \bar{x})^2}{n-1}}$$

![bg left:20%](images/dandelion_dispersion.jpg)

---

<!-- _class: cols-2 -->
<!-- math-verified: mean=15.9, var_pop=790.09, sd_pop=28.11 -->

### 🧮 Computing the **Standard Deviation**

```text
Data (n=10): 3, 4, 5, 6, 7, 7, 8, 9, 10, 100
```

| $i$ | $x_i$ | $x_i - \bar{x}$ | $(x_i - \bar{x})^2$ |
| ---: | ---: | ---: | ---: |
| 1 | 3 | -12.9 | 166.41 |
| 2 | 4 | -11.9 | 141.61 |
| 3 | 5 | -10.9 | 118.81 |
| 4 | 6 | -9.9 | 98.01 |
| 5 | 7 | -8.9 | 79.21 |
| 6 | 7 | -8.9 | 79.21 |
| 7 | 8 | -7.9 | 62.41 |
| 8 | 9 | -6.9 | 47.61 |
| 9 | 10 | -5.9 | 34.81 |
| 10 | 100 | 84.1 | 7,072.81 |
| **Sum** | **159.0** | **0.0** | **7,900.90** |
| **Mean** | **15.9** | **0.0** | **790.09** |

![split]()

<div class="math-resolution">

**Mean ($\bar{x}$):** $\bar{x} = \dfrac{159}{10} = 15.9$

**Population Variance ($\sigma^2$):** $\sigma^2 = \dfrac{7,900.9}{10} = 790.09$

**Population SD ($\sigma$):** $\sigma = \sqrt{790.09} \approx 28.11$

**Interpretation:** Observations deviate by about 28.11 units from the mean.

</div>

> Shall we compute the standard deviation without the *outlier* (100) as an exercise?

---

## Coefficient of Variation (CV)

> [](#d) 🐼 vs 🐘 Which animal shows greater weight variability: pandas or elephants?

$$CV = \frac{\sigma}{\bar{x}} \times 100\%$$

> [DEF](#card) Expresses the standard deviation as a percentage of the mean, allowing variability comparisons across groups with different scales or means.

![bg right:35%](images/elephant.jpg)

<!-- A group of pandas may have SD = 20 kg and a group of elephants may have SD = 200 kg, yet the pandas' coefficient of variation can still be larger, since 200 kg is small relative to an elephant's average weight while 20 kg is large relative to a panda's. -->

> [](#a) ⚠️ Requires a **positive mean**.
> ⚠️ **Caution** when $\bar{x} \approx 0$.

---

<!-- _class: cols-2 -->
<!-- math-verified: mean=15.9, var_pop=790.09, sd_pop=28.11, cv_pop=176.8%, var_samp=877.88, sd_samp=29.63, cv_samp=186.4% -->

### 🧮 Computing the **Coefficient of Variation (CV)**

```text
Data (n=10): 3, 4, 5, 6, 7, 7, 8, 9, 10, 100
```

| Measure | Formula | Value |
| :--- | :--- | :---: |
| **Mean ($\bar{x}$)** | $\dfrac{\sum x_i}{n}$ | $15.9$ |
| **Pop. Variance ($\sigma^2$)** | $\dfrac{\sum (x_i - \bar{x})^2}{n}$ | $790.09$ |
| **Pop. SD ($\sigma$)** | $\sqrt{\sigma^2}$ | $28.11$ |
| **Sample Variance ($s^2$)** | $\dfrac{\sum (x_i - \bar{x})^2}{n-1}$ | $877.88$ |
| **Sample SD ($s$)** | $\sqrt{s^2}$ | $29.63$ |

![split]()

<div class="math-resolution">

- **Population**:
  $$CV = \left( \dfrac{\sigma}{\bar{x}} \right) \times 100\% = \left( \dfrac{28.11}{15.9} \right) \times 100\% \approx 176.8\%$$
- **Sample**:
  $$CV = \left( \dfrac{s}{\bar{x}} \right) \times 100\% = \left( \dfrac{29.63}{15.9} \right) \times 100\% \approx 186.4\%$$

</div>

> The typical deviation is $176.8\%$ of the mean, indicating **very high relative dispersion**.

---

<!-- Reference: Sonia Vieira, Introdução à Bioestatística, Chapter 4 (Example 4.5.3) -->
<!-- math-verified: weight_cv=18.42%, length_cv=4.74%, ratio=3.89x -->

### Example 4: Morphological Variability in Dogs

![bg left:33%](images/dalmatian_dog_breed.jpg)

> Measurements on 10 dogs: weight and length. **Which variable is proportionally more variable?**

| Variable | Mean | $s$ | $CV$ ($\%$) |
| :--- | :---: | :---: | :---: |
| **Weight ($\text{kg}$)** | $20.3$ | $3.74$ | $\mathbf{18.4}$ |
| **Length ($\text{cm}$)** | $102.3$ | $4.85$ | $\mathbf{4.7}$ |

- **Conclusion:** Standard deviation cannot compare different units. The dimensionless $CV$ shows that weight is **$\sim 4\times$ more variable**.

---

<!-- Reference: adapted from Sonia Vieira, Introdução à Bioestatística, Chapter 4 (Section 4.4) -->
<!-- math-verified: children_cv=66.67%, elderly_cv=3.64%, ratio=18.33x -->

### Example 5: Children vs. Older Adults

![bg right:20%](images/nurse_caring_newborn_baby.jpg)

> [](#d) Two distinct age groups (children and older adults) share the exact same standard deviation ($s = 2.0\text{ years}$). Is standard deviation alone enough to compare variability between groups with such different means?

| Group | Mean ($\bar{x}$) | Standard Deviation ($s$) | $CV$ ($\%$) |
| :--- | :---: | :---: | :---: |
| **Children ($1, 3, 5\text{ yrs}$)** | $3.0\text{ yrs}$ | $2.0\text{ yrs}$ | $\mathbf{66.7\%}$ |
| **Older adults ($53, 55, 57\text{ yrs}$)** | $55.0\text{ yrs}$ | $2.0\text{ yrs}$ | $\mathbf{3.6\%}$ |

> 👶 vs 👴 The same spread ($s = 2.0\text{ yrs}$) equals **$66.7\%$ of the children's mean** (very high relative dispersion) versus only **$3.6\%$ of the older adults' mean** ($\sim 18\times$ more variable in children).

---

## Summary of Measures of Dispersion

| Measure | Formula | Unit | Robustness | Primary Use / Interpretation |
| :--- | :---: | :---: | :---: | :--- |
| **Range ($R$)** | $x_{\max} - x_{\min}$ | Same | ❌ Sensitive | Total span of variation in the data |
| **Interquartile Range ($IQR$)** | $Q_3 - Q_1$ | Same | ✅ Robust | Spread of the middle $50\%$ (skewed data) |
| **Mean Absolute Deviation ($MAD$)** | $\dfrac{\sum \vert x_i - \bar{x} \vert}{n}$ | Same | ⚠️ Moderate | Average absolute distance from the mean |
| **Variance** | Pop: $\sigma^2 = \frac{\sum(x_i - \bar{x})^2}{n}$ <br> Samp: $s^2 = \frac{\sum(x_i - \bar{x})^2}{n-1}$ | Squared ($\text{u}^2$) | ❌ Sensitive | Average squared deviation (basis for inference) |
| **Standard Deviation** | Pop: $\sigma = \sqrt{\sigma^2}$ <br> Samp: $s = \sqrt{s^2}$ | Same | ❌ Sensitive | Typical deviation from the mean |
| **Coefficient of Variation ($CV$)** | Pop: $\frac{\sigma}{\bar{x}}\times 100\%$ <br> Samp: $\frac{s}{\bar{x}}\times 100\%$ | Percent ($\%$) | ❌ Sensitive | Relative dispersion (compares different scales) |

---

<!-- _class: cols-2 -->

## Practical Guide: Choosing a Dispersion Measure

> [](#d) Which pair of summary statistics best describes biological data?

> [01](#card) **Symmetric Data (no *outliers*)**
> - **Ideal pair:** Mean ($\bar{x}$) + Standard Deviation ($s$)
> - Uses every observation and underpins statistical inference.

![split]()

> [02](#card) **Skewed Data or with *Outliers***
> - **Ideal pair:** Median ($\tilde{x}$) + Interquartile Range ($IQR$)
> - Resistant measures unaffected by extreme values.

> [03](#card) **Comparing Different Units or Means**
> - **Recommended measure:** Coefficient of Variation ($CV$)
> - Dimensionless ($\%$), ideal for comparing different quantities (e.g., weight in $\text{kg}$ vs. height in $\text{cm}$).

---

<!-- Reference: Sonia Vieira, Introdução à Bioestatística, Chapter 4 (Solved Exercise 4.5.1) -->

### Case Study: Cholesterol Levels

![bg right:33%](images/blood_test_tubes.jpg)

During a preventive health checkup, serum cholesterol levels ($\text{mg/dL}$) were measured in 5 adult patients:

```text
Data (n=5): 260, 160, 200, 210, 240  (mg/dL)
```

> [](#d) **Question:** Do these patients show a homogeneous lipid profile, or is individual variation clinically meaningful? How can we quantify this spread in interpretable clinical units ($\text{mg/dL}$)?

---

<!-- _class: cols-2 -->
<!-- math-verified: n=5, sum=1070, mean=214.0, sum_abs=144, sum_sq=5920 -->

#### Solution (Part 1)

- To evaluate variability, we measure how far each patient's cholesterol lies from the reference mean ($\bar{x} = 214\text{ mg/dL}$).
- Because signed deviations cancel out ($\sum = 0$), we use absolute values ($\vert \cdot \vert$) and squares ($(\cdot)^2$) to quantify dispersion.

| $i$ | Cholesterol ($x_i$) | $x_i - \bar{x}$ | $\vert x_i - \bar{x} \vert$ | $(x_i - \bar{x})^2$ |
| :---: | :---: | :---: | :---: | :---: |
| 1 | $260$ | $+46$ | $46$ | $2,116$ |
| 2 | $160$ | $-54$ | $54$ | $2,916$ |
| 3 | $200$ | $-14$ | $14$ | $196$ |
| 4 | $210$ | $-4$ | $4$ | $16$ |
| 5 | $240$ | $+26$ | $26$ | $676$ |
| **Sum** | **$1,070$** | **$0$** | **$144$** | **$5,920$** |

![split]()

<div class="math-resolution">

- **Mean ($\bar{x}$):** $\bar{x} = \dfrac{1,070}{5} = 214.0\text{ mg/dL}$ (central reference point)
- **Zero-sum deviations ($\sum (x_i - \bar{x}) = 0$):** Confirms why negative signs must be handled.

</div>

---

<!-- math-verified: range=100.0, MAD=28.8, var_samp=1480.0, sd_samp=38.47, cv=17.98% -->

![bg right:33%](images/blood_test_tubes.jpg)

#### Solution (Part 2)

| Measure | Formula | Calculation | Result |
| :--- | :--- | :--- | :---: |
| **Range ($R$)** | $x_{\max} - x_{\min}$ | $260 - 160$ | **$100.0\text{ mg/dL}$** |
| **Mean Abs. Dev. ($MAD$)** | $\dfrac{\sum \vert x_i - \bar{x} \vert}{n}$ | $\dfrac{144}{5}$ | **$28.8\text{ mg/dL}$** |
| **Sample Variance ($s^2$)** | $\dfrac{\sum (x_i - \bar{x})^2}{n-1}$ | $\dfrac{5,920}{4}$ | **$1,480.0\text{ (mg/dL)}^2$** |
| **Standard Deviation ($s$)** | $\sqrt{s^2}$ | $\sqrt{1,480.0}$ | **$38.47\text{ mg/dL}$** |
| **Coefficient of Variation ($CV$)** | $\left(\dfrac{s}{\bar{x}}\right) \times 100\%$ | $\left(\dfrac{38.47}{214.0}\right) \times 100\%$ | **$17.98\%$** |

---

#### Biological and Clinical Conclusion

![bg right:33%](images/blood_test_tubes.jpg)

> [CLINICAL](#card) **Clinical Interpretation ($s = 38.47\text{ mg/dL}$)**
> Standard deviation returns dispersion to physiological units ($\text{mg/dL}$), showing patients typically vary by $\sim 38.5\text{ mg/dL}$ around the mean of $214\text{ mg/dL}$.

> [HOMOGENEITY](#card) **Homogeneity Assessment ($CV = 17.98\%$)**
> Relative dispersion is moderate ($< 20\%$), indicating expected biological variability among individuals without extreme divergence.

---

## Practice Exercise

**Problem Scenario**: Plant Growth

![bg right:30%](images/fertilizantes.jpg)

> [](#d) **Biological Experiment:** A team investigated whether exposing bean plants to different lighting conditions affects variability in stem height ($\text{cm}$) after 30 days of growth:

```text
Group 1 (Natural Light, n=10):    15, 16, 17, 18, 19, 20, 20, 21, 22, 25  (cm)
Group 2 (Artificial Light, n=10): 10, 12, 13, 14, 20, 25, 27, 30, 31, 35  (cm)
```

> 🌿 **Goal:** Evaluate both the mean and the consistency of biological response under each lighting condition.

---

<!-- _class: cols-2 -->

### Analysis Questions

> [01](#card) **Mean vs. Growth Profile**
> Compute the mean ($\bar{x}$) for both groups. Was average growth similar? Does the mean alone adequately describe both crops?

> [02](#card) **Quantifying Dispersion ($s$ and $CV$)**
> Compute the standard deviation ($s$) and coefficient of variation ($CV$) for Natural Light and Artificial Light. Which group was more heterogeneous?

![split]()

> [03](#card) **Technical Recommendation & Decision**
> If a grower wants a batch with **homogeneous and predictable** height, which lighting condition would you recommend based on $CV$? Justify your choice.

![bg left:20%](images/fertilizantes.jpg)

---

# Thank You!
